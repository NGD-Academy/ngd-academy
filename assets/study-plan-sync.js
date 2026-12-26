/* NGD Academy — حفظ خطة المذاكرة في حساب الطالب.
   الأولوية لجدول public.ngd_study_plans بعد تفعيله بملف SQL، ومعه نسخة
   في بيانات حساب Supabase Auth حتى تعمل الخطة من أي جهاز فورًا وقبل
   تفعيل الجدول. النسخة المحلية تبقى للزائر غير المسجل وللعمل دون اتصال. */
(function () {
  'use strict';

  var INPUT_KEY = 'ngd-plan-inputs';
  var CHECKS_KEY = 'ngd-plan-checks';
  var UPDATED_KEY = 'ngd-plan-updated-at';
  var META_KEY = 'ngd_study_plan';
  var TABLE = 'ngd_study_plans';

  var client = null;
  var user = null;
  var readyPromise = null;
  var saveTimer = null;
  var lastSavedJson = '';
  var accountRecord = null; // {inputs, checks, updated_at, deleted_at, source}

  function parseJson(value, fallback) {
    try {
      var parsed = typeof value === 'string' ? JSON.parse(value) : value;
      return parsed == null ? fallback : parsed;
    } catch (_) { return fallback; }
  }
  function cleanInputs(inputs) {
    if (!inputs || typeof inputs !== 'object' || !inputs.course) return null;
    var rest = Array.isArray(inputs.rest)
      ? inputs.rest.map(Number).filter(function (d) { return d >= 0 && d <= 6; })
      : [5];
    return {
      course: String(inputs.course).slice(0, 80),
      start: String(inputs.start || '').slice(0, 10),
      mode: inputs.mode === 'end' ? 'end' : 'days',
      days: Math.min(365, Math.max(1, Number(inputs.days) || 14)),
      end: String(inputs.end || '').slice(0, 10),
      hours: Math.min(12, Math.max(0.25, Number(inputs.hours) || 1)),
      rest: Array.from(new Set(rest))
    };
  }
  function cleanChecks(checks) {
    var out = {};
    if (!checks || typeof checks !== 'object' || Array.isArray(checks)) return out;
    Object.keys(checks).slice(0, 40).forEach(function (key) {
      if (!Array.isArray(checks[key])) return;
      out[String(key).slice(0, 160)] = checks[key]
        .map(function (id) { return String(id).slice(0, 40); })
        .filter(Boolean).slice(0, 100);
    });
    return out;
  }
  function normalizeRecord(record, source) {
    if (!record || typeof record !== 'object') return null;
    var deletedAt = record.deleted_at || record.deletedAt || null;
    var inputs = cleanInputs(record.inputs || record.plan || record);
    if (!inputs && !deletedAt) return null;
    return {
      inputs: inputs,
      checks: cleanChecks(record.checks),
      updated_at: record.updated_at || record.updatedAt || null,
      deleted_at: deletedAt,
      source: source || record.source || 'account'
    };
  }
  function stamp(record) {
    var value = record && (record.deleted_at || record.updated_at);
    var time = value ? Date.parse(value) : 0;
    return Number.isFinite(time) ? time : 0;
  }
  function localRecord() {
    var inputs = cleanInputs(parseJson(localStorage.getItem(INPUT_KEY), null));
    if (!inputs) return null;
    return {
      inputs: inputs,
      checks: cleanChecks(parseJson(localStorage.getItem(CHECKS_KEY), {})),
      updated_at: localStorage.getItem(UPDATED_KEY) || null,
      deleted_at: null,
      source: 'local'
    };
  }
  function writeLocal(record) {
    try {
      if (!record || record.deleted_at || !record.inputs) {
        localStorage.removeItem(INPUT_KEY);
        localStorage.removeItem(CHECKS_KEY);
        if (record && record.deleted_at) localStorage.setItem(UPDATED_KEY, record.deleted_at);
        else localStorage.removeItem(UPDATED_KEY);
        return;
      }
      localStorage.setItem(INPUT_KEY, JSON.stringify(record.inputs));
      localStorage.setItem(CHECKS_KEY, JSON.stringify(record.checks || {}));
      if (record.updated_at) localStorage.setItem(UPDATED_KEY, record.updated_at);
    } catch (_) {}
  }
  function getClient() {
    if (client) return client;
    if (window.NGDPortal && window.NGDPortal.client) {
      client = window.NGDPortal.client;
      return client;
    }
    var cfg = window.NGD_SUPABASE_CONFIG || {};
    if (window.supabase && cfg.supabaseUrl && cfg.supabaseKey) {
      client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey);
    }
    return client;
  }
  async function tableRecord() {
    if (!client || !user) return null;
    try {
      var result = await client.from(TABLE)
        .select('plan,checks,updated_at')
        .eq('user_id', user.id)
        .maybeSingle();
      if (result.error || !result.data) return null;
      return normalizeRecord({
        inputs: result.data.plan,
        checks: result.data.checks,
        updated_at: result.data.updated_at
      }, 'table');
    } catch (_) { return null; }
  }
  function metadataRecord() {
    return normalizeRecord(user && user.user_metadata && user.user_metadata[META_KEY], 'account');
  }
  async function persistAccount(record) {
    if (!client || !user) return { table: false, account: false };
    var tableOk = false;
    var accountOk = false;
    try {
      if (record.deleted_at) {
        var deleted = await client.from(TABLE).delete().eq('user_id', user.id);
        tableOk = !deleted.error;
      } else {
        var saved = await client.from(TABLE).upsert({
          user_id: user.id,
          plan: record.inputs,
          checks: record.checks || {},
          updated_at: record.updated_at
        }, { onConflict: 'user_id' });
        tableOk = !saved.error;
      }
    } catch (_) {}
    try {
      var payload = {};
      payload[META_KEY] = record.deleted_at
        ? { deleted_at: record.deleted_at, updated_at: record.updated_at }
        : {
            inputs: record.inputs,
            checks: record.checks || {},
            updated_at: record.updated_at
          };
      var updated = await client.auth.updateUser({ data: payload });
      accountOk = !updated.error;
      if (updated.data && updated.data.user) user = updated.data.user;
    } catch (_) {}
    return { table: tableOk, account: accountOk };
  }
  async function init() {
    if (readyPromise) return readyPromise;
    readyPromise = (async function () {
      getClient();
      if (!client) return localRecord();
      try {
        var session = await client.auth.getSession();
        user = session.data && session.data.session && session.data.session.user;
      } catch (_) { user = null; }
      if (!user) return localRecord();

      var candidates = [await tableRecord(), metadataRecord()].filter(Boolean);
      candidates.sort(function (a, b) { return stamp(b) - stamp(a); });
      var newest = candidates[0] || null;
      var local = localRecord();

      // خطة محلية أحدث صراحة من نسخة الحساب تُرحَّل للحساب؛ والخطة
      // المحلية القديمة بلا ختم زمني لا تطغى على خطة محفوظة في الحساب.
      if (local && (!newest || (stamp(local) && stamp(local) > stamp(newest)))) {
        accountRecord = local;
        writeLocal(local);
        await persistAccount(local);
        return local;
      }
      accountRecord = newest;
      if (newest) writeLocal(newest);
      return newest && !newest.deleted_at ? newest : null;
    })();
    return readyPromise;
  }
  function scheduleSave(record) {
    var json = JSON.stringify(record);
    if (json === lastSavedJson) return Promise.resolve(accountRecord);
    lastSavedJson = json;
    return new Promise(function (resolve) {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(async function () {
        await init();
        if (user) await persistAccount(record);
        resolve(record);
      }, 650);
    });
  }
  async function save(inputs, checks) {
    var clean = cleanInputs(inputs);
    if (!clean) return null;
    var record = {
      inputs: clean,
      checks: cleanChecks(checks),
      updated_at: new Date().toISOString(),
      deleted_at: null,
      source: 'account'
    };
    accountRecord = record;
    writeLocal(record);
    return scheduleSave(record);
  }
  async function clear() {
    var now = new Date().toISOString();
    var record = {
      inputs: null,
      checks: {},
      updated_at: now,
      deleted_at: now,
      source: 'account'
    };
    accountRecord = record;
    lastSavedJson = JSON.stringify(record);
    writeLocal(record);
    await init();
    if (user) await persistAccount(record);
    return record;
  }

  window.NGDStudyPlanSync = {
    init: init,
    save: save,
    clear: clear,
    localRecord: localRecord,
    accountRecord: function () {
      return accountRecord && !accountRecord.deleted_at ? accountRecord : null;
    },
    isSignedIn: function () { return Boolean(user); }
  };
})();
