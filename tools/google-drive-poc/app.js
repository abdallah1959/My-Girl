(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const state = { token: null, tokenClient: null, file: null, session: null, offset: 0, fileId: null, originalHash: null, uploading: false };
  const CHUNK_SIZE = 8 * 1024 * 1024;
  const SCOPE = "https://www.googleapis.com/auth/drive.file";
  const log = (message) => { $("log").textContent += message + "\n"; };
  const status = (message) => { $("status").textContent = message; };
  const setProgress = () => { $("progress").value = state.file ? Math.floor(state.offset / state.file.size * 100) : 0; };
  const authHeaders = () => ({ Authorization: "Bearer " + state.token });
  const sha256 = async (blob) => {
    const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  };
  const requireFile = () => {
    const file = $("file").files[0];
    if (!file) throw new Error("اختار ملف اختبار أولًا.");
    if (file.size === 0) throw new Error("اختار ملفًا غير فارغًا للاختبار.");
    if (file.size > 250 * 1024 * 1024) throw new Error("الاختبار محدود بـ250MB.");
    state.file = file;
    return file;
  };
  const requireToken = () => {
    if (!state.token) throw new Error("اتصل بحساب Google أولًا.");
  };
  const reportError = (error) => { log("خطأ: " + (error?.message || String(error))); if (state.session && state.file) $("resume").disabled = false; status("توقف الاختبار — راجع السجل. يمكنك محاولة الاستكمال من نفس الصفحة."); };
  async function connect() {
    const clientId = $("clientId").value.trim();
    if (!clientId) throw new Error("أدخل OAuth Client ID.");
    if (!window.google?.accounts?.oauth2) throw new Error("مكتبة Google لم تُحمّل بعد. حدّث الصفحة بعد لحظات.");
    state.tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      callback: (response) => {
        if (response.error) { reportError(new Error(response.error)); return; }
        state.token = response.access_token;
        $("upload").disabled = false;
        $("disconnect").disabled = false;
        log("تم استلام رمز وصول مؤقت. الصلاحية المطلوبة: drive.file");
        status("متصل مؤقتًا. اختر ملفًا واضغط رفع الملف.");
      }
    });
    state.tokenClient.requestAccessToken({ prompt: "consent" });
  }
  async function startUpload() {
    requireToken();
    const file = requireFile();
    state.originalHash = await sha256(file);
    log("SHA-256 الأصلي: " + state.originalHash);
    const response = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,size,mimeType", {
      method: "POST",
      headers: { ...authHeaders(), "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": file.type || "application/octet-stream", "X-Upload-Content-Length": String(file.size) },
      body: JSON.stringify({ name: "DAFTARNA_POC_" + new Date().toISOString().replace(/[:.]/g, "-") + "_" + file.name })
    });
    if (!response.ok) throw new Error("تعذر بدء جلسة الرفع: HTTP " + response.status + " " + await response.text());
    state.session = response.headers.get("Location");
    if (!state.session) throw new Error("لم يرجع Google عنوان جلسة الرفع Location؛ لا يمكن المتابعة.");
    state.offset = 0;
    state.fileId = null;
    log("بدأت جلسة رفع مؤقتة. لن نحفظ عنوان الجلسة على القرص.");
    await continueUpload();
  }
  async function queryOffset() {
    const response = await fetch(state.session, {
      method: "PUT",
      headers: { ...authHeaders(), "Content-Range": "bytes */" + state.file.size }
    });
    if (response.status === 200 || response.status === 201) {
      const data = await response.json();
      state.fileId = data.id;
      state.offset = state.file.size;
      return true;
    }
    if (response.status !== 308) throw new Error("فشل الاستعلام عن حالة الجلسة: HTTP " + response.status);
    const range = response.headers.get("Range");
    state.offset = range ? Number(range.match(/-(\d+)$/)?.[1] || 0) + 1 : 0;
    return false;
  }
  async function continueUpload() {
    requireToken();
    if (!state.session || !state.file) throw new Error("لا توجد جلسة رفع قابلة للاستكمال في هذه الصفحة.");
    if (state.uploading) return;
    state.uploading = true;
    try {
      const completed = await queryOffset();
      if (completed) { finishUpload(); return; }
      while (state.offset < state.file.size) {
        const start = state.offset;
        const end = Math.min(start + CHUNK_SIZE, state.file.size);
        const chunk = state.file.slice(start, end);
        const response = await fetch(state.session, {
          method: "PUT",
          headers: { ...authHeaders(), "Content-Range": "bytes " + start + "-" + (end - 1) + "/" + state.file.size },
          body: chunk
        });
        if (response.status === 200 || response.status === 201) {
          const data = await response.json();
          state.fileId = data.id;
          state.offset = state.file.size;
          break;
        }
        if (response.status !== 308) {
          if (response.status === 401) throw new Error("انتهت صلاحية رمز الوصول. اتصل مجددًا ثم اضغط استكمال الرفع؛ لا تبدأ جلسة جديدة.");
          throw new Error("توقف الرفع عند " + start + ": HTTP " + response.status + ". اضغط استكمال الرفع بعد معالجة السبب.");
        }
        const range = response.headers.get("Range");
        state.offset = range ? Number(range.match(/-(\d+)$/)?.[1] || 0) + 1 : end;
        setProgress();
        status("جارٍ الرفع: " + Math.floor(state.offset / state.file.size * 100) + "%");
      }
      finishUpload();
    } finally { state.uploading = false; }
  }
  function finishUpload() {
    setProgress();
    if (!state.fileId) { status("اكتمل إرسال البيانات، لكن لم يصل معرّف الملف بعد. اضغط استكمال الرفع للاستعلام."); return; }
    log("اكتمل الرفع. Drive file ID: " + state.fileId);
    $("verify").disabled = false;
    $("delete").disabled = false;
    $("resume").disabled = true;
    status("اكتمل الرفع. اضغط تنزيل ومقارنة SHA-256 للتحقق.");
  }
  async function verifyDownload() {
    requireToken();
    if (!state.fileId || !state.file) throw new Error("لا يوجد ملف مرفوع للتحقق.");
    const response = await fetch("https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(state.fileId) + "?alt=media", { headers: authHeaders() });
    if (!response.ok) throw new Error("فشل التنزيل للتحقق: HTTP " + response.status);
    const downloaded = await response.blob();
    const downloadedHash = await sha256(downloaded);
    log("SHA-256 بعد التنزيل: " + downloadedHash);
    log("حجم الملف الأصلي/المنزّل: " + state.file.size + " / " + downloaded.size + " bytes");
    if (downloaded.size === state.file.size && downloadedHash === state.originalHash) {
      log("النتيجة: تطابق كامل للحجم والبصمة.");
      status("نجح اختبار سلامة الملف.");
    } else {
      log("النتيجة: عدم تطابق — لا تعتمد هذا المسار قبل التحقيق.");
      status("فشل اختبار سلامة الملف.");
    }
  }
  async function deleteUploadedFile() {
    requireToken();
    if (!state.fileId) throw new Error("لا يوجد ملف اختبار مرفوع لحذفه.");
    if (!window.confirm("هل تريد حذف ملف الاختبار الذي أنشأته هذه الأداة من Google Drive؟")) return;
    const response = await fetch("https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(state.fileId), { method: "DELETE", headers: authHeaders() });
    if (!response.ok) throw new Error("فشل حذف ملف الاختبار: HTTP " + response.status);
    log("تم حذف ملف الاختبار من Google Drive: " + state.fileId);
    state.fileId = null;
    state.session = null;
    $("verify").disabled = true;
    $("delete").disabled = true;
    status("تم حذف ملف الاختبار. يمكنك الآن إنهاء الاتصال.");
  }
  function disconnect() {
    if (state.token) {
      google.accounts.oauth2.revoke(state.token, () => log("تم إرسال طلب إلغاء صلاحية رمز الاختبار."));
    }
    state.token = null;
    state.tokenClient = null;
    $("upload").disabled = true;
    $("verify").disabled = true;
    $("delete").disabled = true;
    $("disconnect").disabled = true;
    status("تم إنهاء جلسة الاختبار محليًا.");
  }
  $("connect").addEventListener("click", () => connect().catch(reportError));
  $("upload").addEventListener("click", () => startUpload().catch(reportError));
  $("resume").addEventListener("click", () => continueUpload().catch(reportError));
  $("verify").addEventListener("click", () => verifyDownload().catch(reportError));
  $("delete").addEventListener("click", () => deleteUploadedFile().catch(reportError));
  $("disconnect").addEventListener("click", disconnect);
  $("file").addEventListener("change", () => {
    try {
      const file = requireFile();
      log("تم اختيار: " + file.name + " (" + file.size + " bytes)");
      $("upload").disabled = !state.token;
    } catch (error) { reportError(error); }
  });
  window.addEventListener("unhandledrejection", (event) => reportError(event.reason));
})();