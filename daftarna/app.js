import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://kzurbfugwepmydgtomhl.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Ve35pXAKAIb2dAAo384NvQ_2cB23DeO";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

// Keep false until the Edge Function is deployed and all server-side secrets are configured.
const INVITATIONS_ENABLED = false;

const $ = (id) => document.getElementById(id);
const authView = $("auth-view");
const appView = $("app-view");
const authMessage = $("auth-message");
const busy = $("busy");
const list = $("content-list");
let currentSpaceId = null;
let loginSubmissionActive = false;

const sections = {
  memories: { title: "الذكريات", eyebrow: "OUR MEMORIES", table: "memories", fields: ["title", "body"], date: "happened_at", form: [{key:"title",label:"عنوان الذكرى"},{key:"body",label:"احكيلنا عنها",area:true},{key:"happened_at",label:"تاريخ الذكرى",type:"date"}] },
  messages: { title: "رسائلنا", eyebrow: "OUR WORDS", table: "messages", fields: ["body"], date: "created_at", form: [{key:"body",label:"اكتب رسالتك",area:true}] },
  albums: { title: "الألبومات", eyebrow: "OUR ALBUMS", table: "albums", fields: ["title", "description"], date: "created_at", form: [{key:"title",label:"اسم الألبوم"},{key:"description",label:"وصف الألبوم",area:true}] },
  love_notes: { title: "ليه بحبك", eyebrow: "100 LITTLE REASONS", table: "love_notes", fields: ["body"], date: "created_at", form: [{key:"body",label:"سبب جديد",area:true}] },
  questions: { title: "أسئلتنا", eyebrow: "GET TO KNOW US", table: "questions", fields: ["prompt"], date: "created_at" },
  promises: { title: "وعودنا", eyebrow: "OUR PROMISES", table: "promises", fields: ["title", "body"], date: "created_at", form: [{key:"title",label:"عنوان الوعد"},{key:"body",label:"تفاصيل الوعد",area:true}] },
  wishes: { title: "أمنياتنا", eyebrow: "OUR WISHES", table: "wishes", fields: ["body"], date: "created_at", form: [{key:"body",label:"أمنيتك",area:true}] },
  special_dates: { title: "مواعيدنا", eyebrow: "SAVE THE DATES", table: "special_dates", fields: ["title", "notes"], date: "event_date", form: [{key:"title",label:"المناسبة"},{key:"event_date",label:"التاريخ",type:"date"},{key:"notes",label:"تفاصيل",area:true}] },
  capsules: { title: "الكبسولات الزمنية", eyebrow: "OPEN AT THE RIGHT TIME", table: "capsules", fields: ["title"], date: "release_at" }
};

function setBusy(value) { busy.hidden = !value; }
function setMessage(message, success = false) {
  authMessage.textContent = message;
  authMessage.classList.toggle("success", success);
}
function clearPrivateView() {
  currentSpaceId = null;
  list.replaceChildren();
  document.getElementById("composer")?.remove();
  $("welcome-user").textContent = "";
}

function showAuth(message = "") {
  appView.hidden = true;
  authView.hidden = false;
  clearPrivateView();
  setBusy(false);
  if (message) setMessage(message);
}
function setWelcomeTitle(name) {
  const heading = $("welcome-title");
  heading.replaceChildren(document.createTextNode("أهلاً بيك في "));
  const emphasis = document.createElement("em");
  emphasis.textContent = name;
  heading.append(emphasis);
}
async function showApp(user) {
  setBusy(true);
  try {
    const { data: membership, error: memberError } = await supabase
      .from("space_members").select("space_id, role").eq("user_id", user.id).maybeSingle();
    if (memberError) throw memberError;
    if (!membership) {
      await supabase.auth.signOut();
      showAuth("الحساب ده لسه مش مضاف لمساحة دفترنا. لازم توصلك دعوة الأول.");
      return;
    }
    const { data: space, error: spaceError } = await supabase
      .from("spaces").select("id, name").eq("id", membership.space_id).single();
    if (spaceError) throw spaceError;
    currentSpaceId = space.id;
    $("welcome-user").textContent = user.email || "عضو في دفترنا";
    setWelcomeTitle(space.name);
    document.querySelector(".admin-tab").hidden = membership.role !== "admin";
    authView.hidden = true;
    appView.hidden = false;
    await loadSection("memories");
  } catch (error) {
    console.error(error);
    await supabase.auth.signOut();
    showAuth("حصلت مشكلة في التحقق من عضويتك. جرّب تاني بعد شوية.");
  } finally { setBusy(false); }
}
function makeCard(row, section) {
  const card = document.createElement("article");
  card.className = "item-card";
  const heading = document.createElement("h3");
  const title = section.fields.map((field) => row[field]).find(Boolean) || "ذكرى من دفترنا";
  heading.textContent = title;
  card.append(heading);
  const bodyField = section.fields.find((field) => field !== "title" && field !== "prompt") || null;
  if (bodyField && row[bodyField] && row[bodyField] !== title) {
    const body = document.createElement("p");
    body.textContent = row[bodyField];
    card.append(body);
  }
  if (section.date && row[section.date]) {
    const meta = document.createElement("div");
    meta.className = "item-meta";
    const date = new Date(row[section.date]);
    meta.textContent = Number.isNaN(date.getTime()) ? String(row[section.date]) : date.toLocaleDateString("ar-EG");
    card.append(meta);
  }
  return card;
}

function renderComposer(section) {
  const old = document.getElementById("composer");
  if (old) old.remove();
  if (!section.form) return;
  const form = document.createElement("form");
  form.id = "composer";
  form.className = "composer";
  const heading = document.createElement("strong");
  heading.textContent = "ضيف حاجة جديدة";
  form.append(heading);
  for (const field of section.form) {
    const label = document.createElement("label");
    label.textContent = field.label;
    const control = field.area ? document.createElement("textarea") : document.createElement("input");
    control.name = field.key;
    control.required = true;
    control.placeholder = field.label;
    if (field.type) control.type = field.type;
    label.append(control);
    form.append(label);
  }
  const submit = document.createElement("button");
  submit.type = "submit";
  submit.className = "primary-button";
  submit.textContent = "حفظ في دفترنا";
  form.append(submit);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const payload = { space_id: currentSpaceId };
    for (const field of section.form) {
      const value = form.elements[field.key].value.trim();
      if (!value) return;
      payload[field.key] = field.type === "date" ? new Date(value + "T12:00:00").toISOString() : value;
    }
    const { data: { user } } = await supabase.auth.getUser();
    if (section.table === "messages") payload.sender_id = user.id;
    else payload.created_by = user.id;
    if (section.table === "special_dates") payload.event_date = form.elements.event_date.value;
    submit.disabled = true;
    const { error } = await supabase.from(section.table).insert(payload);
    submit.disabled = false;
    if (error) {
      console.error(error);
      submit.textContent = "تعذر الحفظ — حاول تاني";
      return;
    }
    await loadSection(Object.keys(sections).find(key => sections[key] === section));
  });
  const panel = document.querySelector(".content-panel");
  panel.insertBefore(form, list);
}


async function loadAdminPanel() {
  document.getElementById("composer")?.remove();

  const loading = document.createElement("div");
  loading.className = "empty-state";
  loading.textContent = "جاري تحميل لوحة التحكم…";
  list.replaceChildren(loading);

  const [membersResult, profileResult] = await Promise.all([
    supabase.from("space_members")
      .select("user_id, role, joined_at")
      .eq("space_id", currentSpaceId)
      .order("joined_at", { ascending: true }),
    supabase.from("profiles")
      .select("user_id, display_name, avatar_key")
  ]);

  if (membersResult.error || profileResult.error) {
    console.error(membersResult.error || profileResult.error);
    const failed = document.createElement("div");
    failed.className = "empty-state";
    failed.textContent = "مش قادرين نحمّل بيانات الإدارة دلوقتي.";
    list.replaceChildren(failed);
    return;
  }

  const memberIds = (membersResult.data || []).map((member) => member.user_id);
  const profiles = new Map(
    (profileResult.data || [])
      .filter((profile) => memberIds.includes(profile.user_id))
      .map((profile) => [profile.user_id, profile])
  );

  const layout = document.createElement("div");
  layout.className = "admin-layout";

  const membersPanel = document.createElement("section");
  membersPanel.className = "admin-panel";
  const membersHeading = document.createElement("h3");
  membersHeading.textContent = "أعضاء المساحة";
  membersPanel.append(membersHeading);

  const membersMeta = document.createElement("p");
  membersMeta.className = "admin-subtitle";
  membersMeta.textContent = String(membersResult.data?.length || 0) + " من 2 حساب";
  membersPanel.append(membersMeta);

  for (const member of membersResult.data || []) {
    const profile = profiles.get(member.user_id);
    const row = document.createElement("div");
    row.className = "admin-member";

    const name = document.createElement("strong");
    name.textContent = profile?.display_name || "عضو في دفترنا";

    const role = document.createElement("span");
    role.className = "admin-role";
    role.textContent = member.role === "admin" ? "مدير المساحة" : "عضو";

    row.append(name, role);
    membersPanel.append(row);
  }

  const inviteInfo = document.createElement("p");
  inviteInfo.className = "admin-note";
  inviteInfo.textContent = INVITATIONS_ENABLED
    ? "تقدر تدعو الحساب الثاني بالبريد الإلكتروني. الدعوة لا تفتح المساحة إلا بعد قبول البريد وتعيين كلمة المرور."
    : "نموذج الدعوة جاهز، لكنه مقفول حاليًا لحد نشر خدمة الدعوات وضبط أسرارها على الخادم.";
  membersPanel.append(inviteInfo);

  const inviteForm = document.createElement("form");
  inviteForm.className = "composer admin-invite-form";

  const inviteHeading = document.createElement("strong");
  inviteHeading.textContent = "دعوة الحساب الثاني";
  inviteForm.append(inviteHeading);

  const emailLabel = document.createElement("label");
  emailLabel.textContent = "البريد الإلكتروني";
  const emailInput = document.createElement("input");
  emailInput.type = "email";
  emailInput.name = "email";
  emailInput.autocomplete = "email";
  emailInput.placeholder = "name@example.com";
  emailInput.required = true;
  emailInput.disabled = !INVITATIONS_ENABLED || (membersResult.data || []).length >= 2;
  emailLabel.append(emailInput);
  inviteForm.append(emailLabel);

  const nameLabel = document.createElement("label");
  nameLabel.textContent = "الاسم الظاهر (اختياري)";
  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.name = "display_name";
  nameInput.maxLength = 80;
  nameInput.placeholder = "الاسم اللي يظهر في دفترنا";
  nameInput.disabled = !INVITATIONS_ENABLED || (membersResult.data || []).length >= 2;
  nameLabel.append(nameInput);
  inviteForm.append(nameLabel);

  const inviteStatus = document.createElement("p");
  inviteStatus.className = "admin-note";
  inviteStatus.setAttribute("role", "status");
  inviteStatus.setAttribute("aria-live", "polite");
  inviteStatus.textContent = (membersResult.data || []).length >= 2
    ? "المساحة مكتملة بالفعل: حسابان فقط."
    : "لن يتم إرسال أي دعوة قبل تفعيل الخدمة من إعدادات المشروع.";
  inviteForm.append(inviteStatus);

  const inviteButton = document.createElement("button");
  inviteButton.type = "submit";
  inviteButton.className = "primary-button";
  inviteButton.textContent = INVITATIONS_ENABLED ? "إرسال الدعوة" : "الدعوات غير مفعّلة";
  inviteButton.disabled = !INVITATIONS_ENABLED || (membersResult.data || []).length >= 2;
  inviteForm.append(inviteButton);

  inviteForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!INVITATIONS_ENABLED || inviteButton.disabled) return;

    const email = emailInput.value.trim();
    const displayName = nameInput.value.trim();
    if (!email) return;

    inviteButton.disabled = true;
    inviteStatus.textContent = "جاري تجهيز الدعوة…";

    try {
      const { data, error } = await supabase.functions.invoke("invite-member", {
        body: { email, display_name: displayName }
      });

      if (error || !data?.success) {
        console.error("Invitation request failed", error);
        inviteStatus.textContent = "تعذر إرسال الدعوة. راجع إعدادات الخدمة أو حالة الحساب وحاول مرة أخرى.";
        inviteButton.disabled = false;
        return;
      }

      await loadAdminPanel();
      const refreshedStatus = document.querySelector(".admin-invite-form [role='status']");
      if (refreshedStatus) {
        refreshedStatus.textContent = "تم إنشاء الدعوة. " + String(data.message || "على صاحب البريد مراجعة رسالة الدعوة.");
      }
    } catch (error) {
      console.error("Invitation request failed", error);
      inviteStatus.textContent = "حصل خطأ أثناء الاتصال بخدمة الدعوات. لم نتمكن من تأكيد إرسال الدعوة.";
      inviteButton.disabled = false;
    }
  });

  membersPanel.append(inviteForm);

  const countsSpec = [
    ["الذكريات", "memories"],
    ["الرسائل", "messages"],
    ["الألبومات", "albums"],
    ["أسباب الحب", "love_notes"],
    ["الأسئلة", "questions"],
    ["الوعود", "promises"],
    ["الأمنيات", "wishes"],
    ["المواعيد", "special_dates"],
    ["الوسائط", "media_items"],
    ["الكبسولات المفتوحة", "capsules"]
  ];

  const countResults = await Promise.all(
    countsSpec.map(async ([label, table]) => {
      const result = await supabase.from(table)
        .select("id", { count: "exact", head: true })
        .eq("space_id", currentSpaceId);
      return { label, count: result.count ?? 0, error: result.error };
    })
  );

  const statsPanel = document.createElement("section");
  statsPanel.className = "admin-panel";
  const statsHeading = document.createElement("h3");
  statsHeading.textContent = "ملخص دفترنا";
  statsPanel.append(statsHeading);

  const statsGrid = document.createElement("div");
  statsGrid.className = "admin-stats";

  for (const item of countResults) {
    const stat = document.createElement("div");
    stat.className = "admin-stat";

    const value = document.createElement("strong");
    value.textContent = item.error ? "—" : String(item.count);

    const label = document.createElement("span");
    label.textContent = item.label;

    stat.append(value, label);
    statsGrid.append(stat);
  }

  statsPanel.append(statsGrid);
  layout.append(membersPanel, statsPanel);
  list.replaceChildren(layout);
}

async function loadQuestions() {
  const { data: userResult, error: userError } = await supabase.auth.getUser();
  if (userError || !userResult?.user) {
    const failed = document.createElement("div");
    failed.className = "empty-state";
    failed.textContent = "سجل دخولك مرة تانية علشان نعرض إجاباتك الخاصة.";
    list.replaceChildren(failed);
    return;
  }

  const user = userResult.user;
  const [questionResult, answerResult] = await Promise.all([
    supabase.from("questions")
      .select("id, space_id, prompt, options, created_at")
      .eq("space_id", currentSpaceId)
      .order("created_at", { ascending: false })
      .limit(60),
    supabase.from("question_answers")
      .select("question_id, answer, updated_at")
      .eq("space_id", currentSpaceId)
      .eq("user_id", user.id)
  ]);

  if (questionResult.error || answerResult.error) {
    console.error(questionResult.error || answerResult.error);
    const failed = document.createElement("div");
    failed.className = "empty-state";
    failed.textContent = "مش قادرين نحمّل الأسئلة وإجاباتك دلوقتي.";
    list.replaceChildren(failed);
    return;
  }

  const answersByQuestion = new Map(
    (answerResult.data || []).map((item) => [item.question_id, item])
  );

  if (!questionResult.data?.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "لسه مفيش أسئلة هنا. أول سؤال هيبدأ الحكاية.";
    list.replaceChildren(empty);
    return;
  }

  const cards = questionResult.data.map((question) => {
    const card = document.createElement("article");
    card.className = "item-card";

    const heading = document.createElement("h3");
    heading.textContent = question.prompt || "سؤال من دفترنا";
    card.append(heading);

    const saved = answersByQuestion.get(question.id);
    const savedValue = saved?.answer && typeof saved.answer === "object"
      ? String(saved.answer.text ?? "")
      : (typeof saved?.answer === "string" ? saved.answer : "");

    const form = document.createElement("form");
    form.className = "composer question-answer-form";

    const label = document.createElement("label");
    label.textContent = "إجابتك الخاصة";

    const rawOptions = question.options;
    const options = Array.isArray(rawOptions)
      ? rawOptions
      : (Array.isArray(rawOptions?.choices) ? rawOptions.choices : []);

    let control;
    if (options.length > 0) {
      control = document.createElement("select");
      control.required = true;
      const placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "اختار إجابتك";
      placeholder.disabled = true;
      placeholder.selected = !savedValue;
      control.append(placeholder);

      for (const option of options) {
        const value = typeof option === "string"
          ? option
          : String(option?.value ?? option?.label ?? "");
        const caption = typeof option === "string"
          ? option
          : String(option?.label ?? option?.value ?? "");
        if (!value) continue;
        const item = document.createElement("option");
        item.value = value;
        item.textContent = caption;
        control.append(item);
      }
    } else {
      control = document.createElement("textarea");
      control.rows = 3;
      control.placeholder = "اكتب إجابتك هنا…";
      control.value = savedValue;
      control.required = true;
    }
    if (options.length > 0 && savedValue) control.value = savedValue;
    label.append(control);
    form.append(label);

    const status = document.createElement("div");
    status.className = "item-meta";
    status.setAttribute("aria-live", "polite");
    status.textContent = saved
      ? "إجابتك محفوظة لحسابك فقط"
      : "إجابتك مش هتظهر للطرف التاني";
    form.append(status);

    const submit = document.createElement("button");
    submit.type = "submit";
    submit.className = "primary-button";
    submit.textContent = saved ? "تحديث إجابتي" : "حفظ إجابتي";
    form.append(submit);

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const value = control.value.trim();
      if (!value) return;

      submit.disabled = true;
      status.textContent = "جاري حفظ إجابتك…";

      const { error } = await supabase.from("question_answers").upsert({
        space_id: currentSpaceId,
        question_id: question.id,
        user_id: user.id,
        answer: { text: value },
        updated_at: new Date().toISOString()
      }, { onConflict: "question_id,user_id" });

      if (error) {
        console.error(error);
        status.textContent = "تعذر حفظ الإجابة. حاول مرة تانية.";
        submit.disabled = false;
        return;
      }

      status.textContent = "اتحفظت إجابتك الخاصة بنجاح.";
      submit.textContent = "تم الحفظ";
      submit.disabled = false;
    });

    card.append(form);
    return card;
  });

  list.replaceChildren(...cards);
}

async function loadSection(key) {
  const section = sections[key];
  if (!section || !currentSpaceId) return;
  renderComposer(section);
  document.querySelectorAll(".tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.tab === key));
  $("section-title").textContent = section.title;
  $("section-eyebrow").textContent = section.eyebrow;
  const loading = document.createElement("div");
  loading.className = "empty-state";
  loading.textContent = "جاري تحميل المحتوى…";
  list.replaceChildren(loading);
  if (key === "questions") {
    await loadQuestions();
    return;
  }
  const columns = [...new Set(["id", "space_id", ...section.fields, section.date, "created_at"].filter(Boolean))].join(",");
  const { data, error } = await supabase.from(section.table).select(columns)
    .eq("space_id", currentSpaceId).order(section.date || "created_at", { ascending: false }).limit(60);
  if (error) {
    console.error(error);
    const failed = document.createElement("div");
    failed.className = "empty-state";
    failed.textContent = "مش قادرين نحمّل القسم دلوقتي.";
    list.replaceChildren(failed);
    return;
  }
  if (!data?.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = key === "capsules" ? "مفيش كبسولات متاحة للفتح حالياً." : "لسه مفيش محتوى هنا. أول ذكرى هتبدأ الحكاية.";
    list.replaceChildren(empty);
    return;
  }
  list.replaceChildren(...data.map((row) => makeCard(row, section)));
}

$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  setBusy(true); setMessage("");
  loginSubmissionActive = true;
  const email = $("email").value.trim();
  const password = $("password").value;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    loginSubmissionActive = false;
    setBusy(false);
    setMessage("البريد الإلكتروني أو كلمة المرور غير صحيحة، أو الحساب لم يتم تفعيله.");
    return;
  }
  await showApp(data.user);
  loginSubmissionActive = false;
});
$("toggle-password").addEventListener("click", () => {
  const field = $("password");
  const reveal = field.type === "password";
  field.type = reveal ? "text" : "password";
  $("toggle-password").textContent = reveal ? "إخفاء" : "إظهار";
});
$("forgot-password").addEventListener("click", async () => {
  const email = $("email").value.trim();
  if (!email) { setMessage("اكتب بريدك الإلكتروني الأول عشان نبعتلك رابط إعادة التعيين."); return; }
  setBusy(true);
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.href });
  setBusy(false);
  setMessage(error ? "مش قادرين نبعت رابط الاستعادة دلوقتي." : "لو البريد مسجل، هيوصلك رابط إعادة تعيين كلمة المرور.", !error);
});
$("logout").addEventListener("click", async () => {
  setBusy(true);
  const { error } = await supabase.auth.signOut();
  if (error) {
    console.error(error);
    setBusy(false);
    return;
  }
  showAuth();
});
$("tabs").addEventListener("click", async (event) => {
  const tab = event.target.closest("[data-tab]");
  if (!tab) return;
  if (tab.dataset.tab === "admin") {
    $("section-title").textContent = "لوحة التحكم";
    $("section-eyebrow").textContent = "SPACE ADMIN";
    document.querySelectorAll(".tab").forEach((item) => item.classList.toggle("active", item === tab));
    await loadAdminPanel();
    return;
  }
  await loadSection(tab.dataset.tab);
});
supabase.auth.onAuthStateChange((event, session) => {
  if (!loginSubmissionActive && event === "SIGNED_IN" && session?.user && authView.hidden === false) {
    queueMicrotask(() => {
      if (!loginSubmissionActive && authView.hidden === false) {
        showApp(session.user);
      }
    });
  }
});
const { data: sessionData } = await supabase.auth.getSession();
if (sessionData.session?.user) await showApp(sessionData.session.user);
