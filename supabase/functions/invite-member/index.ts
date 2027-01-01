import { createClient } from "npm:@supabase/supabase-js@2";
import { extractBearerToken, normalizeInvitePayload, secureEquals } from "./helpers.ts";

const corsHeaders = {
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-daftarna-bootstrap-secret, x-retry-count, traceparent, tracestate, baggage",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

function jsonResponse(body: Record<string, unknown>, status: number, origin: string | null, allowedOrigin: string) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Access-Control-Allow-Origin": origin || allowedOrigin,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");
  const allowedOrigin = Deno.env.get("DAFTARNA_ALLOWED_ORIGIN") ?? "https://abdallah1959.github.io";

  if (origin && origin !== allowedOrigin) {
    return new Response("Origin not allowed", { status: 403 });
  }

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: { ...corsHeaders, "Access-Control-Allow-Origin": origin || allowedOrigin },
    });
  }

  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405, origin, allowedOrigin);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON body" }, 400, origin, allowedOrigin);
  }

  const normalizedPayload = normalizeInvitePayload(payload);
  if (!normalizedPayload) {
    return jsonResponse({ error: "A valid email address is required" }, 400, origin, allowedOrigin);
  }

  const { email, displayName } = normalizedPayload;

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableKeysRaw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS");
  const redirectTo = Deno.env.get("DAFTARNA_AUTH_REDIRECT_URL");

  if (!supabaseUrl || !publishableKeysRaw || !secretKeysRaw || !redirectTo) {
    return jsonResponse({ error: "Invitation service is not configured" }, 503, origin, allowedOrigin);
  }

  let publishableKey: string;
  let secretKey: string;
  try {
    publishableKey = JSON.parse(publishableKeysRaw).default;
    secretKey = JSON.parse(secretKeysRaw).default;
  } catch {
    return jsonResponse({ error: "Supabase function keys are unavailable" }, 503, origin, allowedOrigin);
  }

  if (!publishableKey || !secretKey) {
    return jsonResponse({ error: "Supabase function keys are unavailable" }, 503, origin, allowedOrigin);
  }

  const admin = createClient(supabaseUrl, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: spaces, error: spacesError } = await admin
    .from("spaces")
    .select("id")
    .order("created_at", { ascending: true })
    .limit(2);

  if (spacesError || !spaces || spaces.length !== 1) {
    return jsonResponse({ error: "The private space is not uniquely configured" }, 503, origin, allowedOrigin);
  }

  const spaceId = spaces[0].id;
  const authorization = request.headers.get("authorization");
  let bootstrap = false;

  if (authorization) {
    const accessToken = extractBearerToken(authorization);
    if (!accessToken) {
      return jsonResponse({ error: "Authentication required" }, 401, origin, allowedOrigin);
    }

    const userClient = createClient(supabaseUrl, publishableKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: userData, error: userError } = await userClient.auth.getUser(accessToken);
    if (userError || !userData.user) {
      return jsonResponse({ error: "Authentication required" }, 401, origin, allowedOrigin);
    }

    const { data: membership, error: membershipError } = await admin
      .from("space_members")
      .select("role")
      .eq("space_id", spaceId)
      .eq("user_id", userData.user.id)
      .maybeSingle();

    if (membershipError || membership?.role !== "admin") {
      return jsonResponse({ error: "Only the space administrator can invite a member" }, 403, origin, allowedOrigin);
    }
  } else {
    const expected = Deno.env.get("DAFTARNA_BOOTSTRAP_SECRET");
    const supplied = request.headers.get("x-daftarna-bootstrap-secret");

    if (!expected || !supplied || !secureEquals(supplied, expected)) {
      return jsonResponse({ error: "Administrator authentication required" }, 401, origin, allowedOrigin);
    }
    bootstrap = true;
  }

  const { count: memberCount, error: countError } = await admin
    .from("space_members")
    .select("user_id", { count: "exact", head: true })
    .eq("space_id", spaceId);

  if (countError) {
    return jsonResponse({ error: "Could not verify the private-space membership limit" }, 503, origin, allowedOrigin);
  }

  const currentCount = memberCount ?? 0;
  if (currentCount >= 2) {
    return jsonResponse({ error: "This private space already has its two members" }, 409, origin, allowedOrigin);
  }

  if (bootstrap && currentCount !== 0) {
    return jsonResponse({ error: "Bootstrap is allowed only before the first member is added" }, 409, origin, allowedOrigin);
  }

  const role = bootstrap ? "admin" : "member";
  const { data: inviteData, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { display_name: displayName },
    redirectTo,
  });

  if (inviteError || !inviteData.user) {
    return jsonResponse({ error: "The invitation could not be created. Check whether the email already has an account." }, 400, origin, allowedOrigin);
  }

  const invitedUserId = inviteData.user.id;
  const { error: membershipInsertError } = await admin
    .from("space_members")
    .insert({ space_id: spaceId, user_id: invitedUserId, role });

  if (membershipInsertError) {
    await admin.auth.admin.deleteUser(invitedUserId);
    return jsonResponse({ error: "The invitation was rolled back because the two-member limit, single-admin rule, or membership rules rejected it." }, 409, origin, allowedOrigin);
  }

  const { error: profileError } = await admin
    .from("profiles")
    .upsert({ user_id: invitedUserId, display_name: displayName });

  if (profileError) {
    await admin.from("space_members").delete().eq("space_id", spaceId).eq("user_id", invitedUserId);
    await admin.auth.admin.deleteUser(invitedUserId);
    return jsonResponse({ error: "The invitation was rolled back because the profile could not be created." }, 500, origin, allowedOrigin);
  }

  return jsonResponse({
    success: true,
    role,
    remainingSlots: Math.max(0, 1 - currentCount),
    message: "Invitation created. The invited person must accept the email invitation and set their password.",
  }, 200, origin, allowedOrigin);
});
