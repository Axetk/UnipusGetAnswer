// ==UserScript==
// @name         医学类继续教育学习平台(已支持华医网,举名教育，河南省继续医学教育学习平台)[AI答题][一键启动][最小化运行]
// @namespace    my-study-site-controlled-payment-acceptance
// @version      5.5.56.1101
// @updateURL    https://api.axetk.icu/payment-test/portal/acceptance-helper.user.js
// @downloadURL  https://api.axetk.icu/payment-test/portal/acceptance-helper.user.js
// @description  当前支持华医网，举名教育，河南省继续医学教育学习平台，视频+考试，脚本一键启动、全自动运行、可最小化运行不会中断；不占网速、不费流量，开热点也能用
// @author  清风徐来
// @match        https://yuancheng.henanyixue.com/*
// @match        *://*.jumingedu.com/*
// @match        *://*.91huayi.com/pages/course.aspx*
// @match        *://*.91huayi.com/pages/cme.aspx*
// @match        *://*.91huayi.com/pages/face.aspx*
// @match        *://*.91huayi.com/course_ware/course_ware.aspx*
// @match        *://*.91huayi.com/course_ware/course_ware_polyv.aspx*
// @match        *://*.91huayi.com/course_ware/course_ware_cc.aspx*
// @match        *://*.91huayi.com/pages/exam.aspx*
// @match        *://*.91huayi.com/pages/exam_result.aspx*
// @run-at       document-start
// @grant        GM_getTab
// @grant        GM_saveTab
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @connect      api.axetk.icu
// @sandbox      raw
// @icon         data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAACL0lEQVR4AexVPUtDQRDcd/BqP36AhQg2YiXYWCqo2NpYK0LEWKnpxC7RSkVBtLaxFRW0tBGs1EYQC3+AH62BxJmLG44zCfeSGBUiN7m3e7sz475wMeL8da2mezqW07mOlfQd8AEUmwRy3ZGbGo6klA3gcLZQlEeJZAUFA0AMNGuRa4Dc1KCWElsDNhHJAZIsxPajK4aRA6sJGWNHEskenlu7oEltUyjIApRjINHKjI6Li0TNpeKY2gbjmCzFyT4zYxPiIln3V3UkkwaP/cBvrX4aSDz+JrqNaSCIj+/7LbclCr9J89xZ659Xi4MNVCNoNN82EDyB7OW5dK4uleGP3j1jrX9eLQ42UI2g0fz/NZC9OBMX9U6i7gnwPbtouYF6Bf2+ihPgTXYyv2hvvdvMmij2pmdkpLfP5yjHPV3dor3s4a3InVzsLRc6D5UN4JdOhUiqmBkaFpKRVM/JxXPN8xeSZ8zpGWP2MvZR0YBf5Mckp6DmfUOaD9nrMhBCHFrTNvAnJpD339fz64tcPT3am+7o5loIxn5dpVh72cObknuN3jwn8OATDWbXZWp/R3jTpY6PhGCseZL6PRRxa9ij/czz19LvQfxgpCineAha+t+RnGa0iQIETWguaIe2MUZ2UfztNSBXc9GMFiQWLjXmqW1ec9vPmEKqlGvhZ1FS1OZ3QN43tw9hYg7yiSeBnqQrTy2riU5rALs1YSLpw+EG4nugKWbAw0Wue3JTQ8V58AkAAP//QnN1AQAAAAZJREFUAwA3IhTYRvG0SwAAAABJRU5ErkJggg==
// @antifeature payment  脚本会请求第三方收费题库进行答题，您可以选择付费或停用答题功能
// @antifeature:zh-TW payment  腳本會請求第三方收費題庫進行答題，您可以選擇付費或停用答案功能
// @tag          华医网
// @tag          举名教育
// @tag          河南省继续医学教育学习平台
// @tag          医学类继续教育
// @tag          学习辅助
// ==/UserScript==

// 使用：完整替换旧脚本，只启用一份；刷新后正常点击播放。
// 5.5.38：固定RTC＋标题；修复播放竞态与继续按钮异常，新增独立关联诊断。浏览器原生省电暂停仍需实测。
// 后台切课与考试返回沿用原流程；手动暂停、异常保护、全部完成或离页时清理保活。
// 诊断日志：页面前台按Ctrl＋Alt＋L导出；不显示保活面板。
// RTC依据本机对照结果保留；长期运行仍需实际验证，无法阻止系统睡眠。

(() => {
// Keep diagnostic controls independent of the optional billing UI.
function diagnosticText(value) {
  return String(value ?? '')
    .replace(/(?:https?|chrome-extension):\/\/[^\s"'<>]+/gi, '[链接已隐藏]')
    .replace(/(?:[0-9a-f]{4}-){9}[0-9a-f]{4}/gi, '[Token已隐藏]')
    .replace(/\bBearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [redacted]')
    .replace(/\b(authorization|cookie|licenseKey|token|accessToken|refreshToken|password|memberId|coursesId|requestId)\s*[:=]\s*([^\s,;]+)/gi, '$1=[redacted]');
}

function diagnosticJSON(data, origin) {
  return JSON.stringify(data, (key, value) => {
    if (key === 'origin' && value === origin) return value;
    if (key === 'requestId' && Number.isSafeInteger(value)) return value;
    if (/^(authorization|cookie|licenseKey|password|token|accessToken|refreshToken|memberId|coursesId|requestId)$/i.test(key)) return '[redacted]';
    return typeof value === 'string' ? diagnosticText(value) : value;
  }, 2);
}

function diagnosticMedia(video) {
  return video ? { readyState: video.readyState, networkState: video.networkState, paused: video.paused,
    ended: video.ended, currentTime: video.currentTime, duration: video.duration, errorCode: video.error?.code || null } : null;
}

function recordDiagnosticStatus(records, message) {
  const status = diagnosticText(message).split('\n', 1)[0].replace(/^(正在进入(?:考核|未完成课程))：.*/, '$1').slice(0, 120);
  if (!status || records.at(-1)?.status === status) return;
  records.push({ time: new Date().toISOString(), status });
  if (records.length > 50) records.shift();
}

function createDiagnosticExporter(w, active, report) {
  const d = w.document;
  let notice, timer;
  function showNotice(text) {
    const head = d.querySelector('#course-helper-dock .helper-head');
    if (!head) return;
    w.clearTimeout(timer);
    notice?.remove();
    notice = d.createElement('div');
    notice.setAttribute('role', 'status');
    notice.style.cssText = 'padding:0 9px 6px;font-size:12px;line-height:1.5;color:#344968';
    notice.textContent = text;
    head.after(notice);
    timer = w.setTimeout(() => notice.remove(), 4000);
  }
  function download(event) {
    if (!event.isTrusted) return;
    if (event.type === 'keydown' && (event.repeat || !event.ctrlKey || !event.altKey || event.shiftKey ||
        event.metaKey || (event.code !== 'KeyL' && String(event.key).toLowerCase() !== 'l'))) return;
    if (!active()) return;
    let url, link;
    try {
      const { filename, data } = report();
      const type = filename.endsWith('.json') ? 'application/json' : 'text/plain;charset=utf-8';
      url = w.URL.createObjectURL(new Blob([diagnosticJSON(data, w.location.origin)], { type }));
      link = d.createElement('a');
      link.hidden = true;
      link.href = url;
      link.download = filename;
      d.body.appendChild(link);
      link.click();
      w.setTimeout(() => w.URL.revokeObjectURL(url), 10000);
      event.preventDefault();
      showNotice('已发起下载，请查看浏览器下载列表。');
    } catch {
      if (url) w.URL.revokeObjectURL(url);
      showNotice('日志导出失败，请检查下载权限后重试。');
    } finally { link?.remove(); }
  }
  d.addEventListener('keydown', download, true);
  return {
    mount(dock) {
      const button = d.createElement('button');
      button.type = 'button';
      button.setAttribute('data-export-diagnostic', '');
      button.setAttribute('aria-label', '导出脱敏诊断日志');
      button.setAttribute('aria-keyshortcuts', 'Control+Alt+L');
      button.title = '导出脱敏诊断日志（Ctrl+Alt+L）';
      button.textContent = '导出日志';
      button.style.cssText = 'margin-left:auto;padding:4px 6px;white-space:nowrap;font-size:11px;background:#eef3fb;color:#31568e;border:0;border-radius:8px';
      button.addEventListener('click', download);
      dock.querySelector('.helper-head').style.columnGap = '4px';
      dock.querySelector('.helper-title').style.cssText = 'overflow:hidden;text-overflow:ellipsis';
      dock.querySelector('[data-dock-toggle]').before(button);
    },
    destroy() {
      d.removeEventListener('keydown', download, true);
      w.clearTimeout(timer);
      notice?.remove();
    }
  };
}
function createUserscriptBillingFetch(gmRequest) {
  return function userscriptBillingFetch(url, options = {}) {
    return new Promise((resolve, reject) => {
      let request = null, settled = false;
      const signal = options.signal;
      const finish = (callback, value) => {
        if (settled) return;
        settled = true;
        signal?.removeEventListener('abort', onAbort);
        callback(value);
      };
      const failure = (name, message) => {
        const error = new Error(message); error.name = name;
        finish(reject, error);
      };
      const onAbort = () => {
        try { request?.abort(); } catch { /* Best-effort cancellation. */ }
        failure('AbortError', 'Request aborted');
      };
      if (signal?.aborted) { onAbort(); return; }
      signal?.addEventListener('abort', onAbort, { once: true });
      try {
        request = gmRequest({
          method: options.method || 'GET', url, headers: options.headers || {}, data: options.body,
          anonymous: true, responseType: 'text', timeout: 65000, redirect: 'error',
          onload(response) {
            if (!Number.isInteger(response.status) || response.status < 100) {
              failure('TypeError', 'Invalid response status'); return;
            }
            try {
              if (response.finalUrl && new URL(response.finalUrl).href !== new URL(url).href) {
                failure('TypeError', 'Redirect blocked'); return;
              }
            } catch { failure('TypeError', 'Invalid response URL'); return; }
            const values = new Map();
            for (const line of String(response.responseHeaders || '').split(/\r?\n/)) {
              const split = line.indexOf(':');
              if (split <= 0) continue;
              const name = line.slice(0, split).trim().toLowerCase(), value = line.slice(split + 1).trim();
              values.set(name, values.has(name) ? `${values.get(name)}, ${value}` : value);
            }
            const body = typeof response.responseText === 'string' ? response.responseText : String(response.response ?? '');
            finish(resolve, {
              status: response.status, ok: response.status >= 200 && response.status < 300,
              headers: { get: name => values.get(String(name).toLowerCase()) ?? null },
              json: async () => JSON.parse(body)
            });
          },
          onerror() { failure('TypeError', 'Request failed'); },
          onabort() { failure('AbortError', 'Request aborted'); },
          ontimeout() { failure('TimeoutError', 'Request timed out'); }
        });
      } catch { failure('TypeError', 'Request setup failed'); }
    });
  };
}

const privilegedBillingFetch = typeof GM_xmlhttpRequest === 'function'
  ? createUserscriptBillingFetch(GM_xmlhttpRequest) : null;

  function validLicenseFormat(key) {
    return typeof key === 'string' && key.length === 49 && /^(?:[0-9A-F]{4}-){9}[0-9A-F]{4}$/.test(key);
  }

function createSharedLicenseStore(validLicenseFormat) {
  if (typeof GM_getValue !== 'function' || typeof GM_setValue !== 'function') return null;
  const key = 'course-helper.shared-license.v1';
  const read = () => {
    try {
      const value = GM_getValue(key, '');
      if (value === '') return undefined;
      return value?.version === 1 && validLicenseFormat(value.licenseKey) && value.status === 'active' &&
        Number.isSafeInteger(value.remaining) && value.remaining >= 0 &&
        Number.isSafeInteger(value.lastVerifyTime) && value.lastVerifyTime > 0 ? value : null;
    } catch { return undefined; }
  };
  const write = value => {
    try { GM_setValue(key, value); return true; } catch { return false; }
  };
  return {
    read,
    save(licenseKey, remaining, lastVerifyTime, mode) {
      const previous = read();
      if (mode !== 'bind' && previous?.licenseKey !== licenseKey &&
          !(mode === 'migrate' && previous === undefined)) return false;
      return write({ version: 1, licenseKey, remaining, status: 'active', lastVerifyTime });
    },
    clear(licenseKey) {
      if (read()?.licenseKey === licenseKey) write(null);
    }
  };
}

function tokenVerificationMessages(code) {
  return ({
    INVALID_LICENSE: 'Token 无效，请检查输入。',
    LICENSE_DISABLED: 'Token 已停用，请联系客服。',
    INSUFFICIENT_BALANCE: '授权次数不足，请充值。',
    REQUEST_TIMEOUT: '验证 Token 请求超时，请稍后重试。',
    BROWSER_TIMEOUT: '浏览器等待超时，请稍后重试。',
    CONNECTION_FAILED: '服务器连接失败或中断，请检查网络后重试。',
    RATE_LIMITED: '操作过于频繁，请稍后重试。',
    CLIENT_BUSY: '当前请求正在处理中，请稍后重试。',
    RESULT_UNCERTAIN: '服务器返回异常，暂时无法验证 Token。',
  })[code] || '暂时无法验证 Token，请稍后重试。';
}

function tokenBalanceTransport(fetcher, fallbackFetcher = null) {
  function readBalance(activeFetcher, url, options) {
    return activeFetcher(url, options).then(async response => {
      if (response.status === 408 || response.status === 504) throw new Error('REQUEST_TIMEOUT');
      if (response.status === 429) return response;
      try {
        const data = await response.json();
        return { ok: response.ok, status: response.status, headers: response.headers, json: () => data };
      } catch (error) {
        if (options.signal?.aborted || error?.name === 'TimeoutError') throw new Error('BROWSER_TIMEOUT');
        if (error?.name === 'TypeError') throw new Error('CONNECTION_FAILED');
        throw new Error('RESULT_UNCERTAIN');
      }
    }, error => {
      const timedOut = options.signal?.aborted || error?.name === 'TimeoutError';
      throw new Error(timedOut ? 'BROWSER_TIMEOUT' : 'CONNECTION_FAILED');
    });
  }

  return (url, options) => {
    if (!url.endsWith('/api/license/balance')) return fetcher(url, options);
    return readBalance(fetcher, url, options).catch(async error => {
      if (error.message !== 'CONNECTION_FAILED') throw error;
      await new Promise(resolve => setTimeout(resolve, 600));
      if (options.signal?.aborted) throw new Error('BROWSER_TIMEOUT');
      try {
        return await readBalance(fetcher, url, options);
      } catch (retryError) {
        if (retryError.message !== 'CONNECTION_FAILED' || !fallbackFetcher) throw retryError;
        if (options.signal?.aborted) throw new Error('BROWSER_TIMEOUT');
        return readBalance(fallbackFetcher, url, options);
      }
    });
  };
}

// Only the visible Huayi player question is eligible. Never infer a verdict from a disappearing dialog.
function huayiClassroomQuestion(box, visible, usable) {
  const cc = box.matches('.ccQuestionBox');
  if (!cc && !box.matches('.pv-ask-modal-wrap, .pv-ask-modal')) return null;
  const shown = selector => [...box.querySelectorAll(selector)].filter(visible);
  const buttons = shown(cc ? '#ccQuestionSubmit' : '.pv-ask-submit');
  const submit = buttons[0];
  if (buttons.length !== 1 || !usable(submit) || shown('.pv-ask-skip, #ccJumpOver').length ||
      !/^提交(?:答案)?$/.test((submit.value || submit.innerText || '').replace(/\s/g, ''))) return null;
  const heads = shown(cc ? '.ccProblem .text' : '.pv-ask-right h3, .pv-ask-content h3, .pv-ask-question');
  const titles = heads.length ? heads : shown(cc ? '.ccProblem' : '.pv-ask-content > p');
  if (titles.length !== 1 || titles[0].querySelector('img, video, input')) return null;
  const raw = titles[0].innerText.trim();
  const title = raw.replace(/^\s*[\[【（(]?\s*(?:单选题|判断题|多选题|单项选择题|多项选择题)\s*[\]】）)]\s*/, '')
    .replace(/\s+/g, ' ').trim();
  if (!title || title.length > 4000 || title === '课堂问答') return null;
  const nodes = shown(cc ? '.ccQuestionList li' : '.pv-ask-content label, .pv-ask-form label');
  if (!nodes.length && !cc) nodes.push(...shown('.pv-ask-content [role="radio"], .pv-ask-content [role="checkbox"]'));
  if (nodes.length < 2 || nodes.length > 26) return null;
  const options = [];
  const types = new Set();
  for (const node of nodes) {
    const input = node.control || node.querySelector('input[type="radio"], input[type="checkbox"]');
    if (!usable(node) || input?.disabled || (input && !box.contains(input)) || node.querySelector('img, video') ||
        node.querySelectorAll('input[type="radio"], input[type="checkbox"]').length > 1) return null;
    const kind = input?.type || node.getAttribute('role');
    if (kind && !['radio', 'checkbox'].includes(kind)) return null;
    if (kind) types.add(kind);
    const strip = value => value.replace(/^\s*[A-Z]\s*[、.．:：)）]\s*/i, '').replace(/\s+/g, ' ').trim();
    let label = strip(node.innerText);
    // Some Polyv templates put the text next to the label inside a single option row.
    if (!label && !cc && node.parentElement.querySelectorAll('label').length === 1) label = strip(node.parentElement.innerText);
    if (!label || label.length > 4000) return null;
    const checked = () => input ? input.checked : node.matches('[aria-checked="true"], .selected, .checked, .active, .on, .pv-ask-checked, .ccSelected') ||
      !!node.querySelector('[aria-checked="true"], .selected, .checked, .pv-ask-checked, .ccSelected');
    options.push({ node, value: label, checked });
  }
  const kind = raw.slice(0, 12) + ' ' + (shown('.ccCheckTips, .pv-ask-type')[0]?.innerText || '');
  if (types.size > 1 || (!types.size && !/单选|判断|多选|单项选择|多项选择/.test(kind))) return null;
  const multiple = types.has('checkbox') || /多选|多项选择/.test(kind);
  if ((multiple && types.has('radio')) || (multiple && /单选题|判断题/.test(kind))) return null;
  // Keep one request identity when a retry reorders the same options.
  const sorted = options.map(o => o.value).sort();
  if (new Set(sorted.map(t => t.normalize('NFKC').replace(/\s+/g,''))).size !== options.length) return null;
  const code = i => String.fromCharCode(65+i);
  const hint = { title, type: multiple ? '1' : '0', option: sorted.map((value,i) => ({ [code(i)]: value })) };
  for (const item of options) item.label = code(sorted.indexOf(item.value));
  return { box, submit, options, hint, key: JSON.stringify(hint), cc };
}

function huayiClassroomVerdict(result) {
  const message = (result.innerText || '').replace(/[ \t　]/g, '');
  const correct = result.matches('.ccRightTips') ||
    /(?:^|\n)(?:课堂问答[！!，,：:]*)?(?:恭喜[你您]?[！!，,：:]*)?(?:[你您](?:的)?)?(?:(?:回答|作答|答题)正确|答对了)(?:[！!，,。.\n]|$)/.test(message);
  const wrong = result.matches('.ccWrongTips') || /(?:回答|作答|答题)(?:错误|不正确|有误)|答错了|未答对/.test(message);
  return correct === wrong ? '' : correct ? 'correct' : 'wrong';
}

// Keep the original order of the stable, text-based labels when the player shuffles the choices.
function huayiClassroomTrial(trial, multiple) {
  const { order } = trial;
  if (!multiple) return trial.attempt < order.length ? [order[trial.attempt++]] : [];
  // Generate one set at a time. The parser allows at most 26 choices.
  while (++trial.attempt < 2 ** order.length) {
    const mask = trial.attempt;
    if (mask & (mask - 1)) return order.filter((_, i) => mask & (1 << i)).sort();
  }
  return [];
}

// The player modifies its input in place. Keep only the fields used by this lesson, never the original objects.
function copyHuayiQuestions(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 200) return [];
  const copy = [];
  for (const row of rows) {
    if (typeof row?.question !== 'string' || row.question.length > 4000 ||
        typeof row.examid !== 'string' || !row.examid.trim() || row.examid.length > 128 ||
        !Array.isArray(row.choices) || row.choices.length < 2 || row.choices.length > 26 ||
        !row.choices.every(c => typeof c?.answer === 'string' && c.answer.length <= 4000 &&
          [0, 1, '0', '1'].includes(c.right_answer))) continue;
    copy.push({ examid: row.examid, question: row.question, skip: !(row.skip === false || row.skip === 'false'),
      showTime: Number.isSafeInteger(row.showTime) ? row.showTime : null,
      multi: typeof row.multi === 'boolean' ? row.multi : undefined,
      choices: row.choices.map(c => ({ answer: c.answer, right_answer: c.right_answer })) });
  }
  return copy;
}

function huayiActiveMatches(view, live, saved) {
  if (!live) return true;
  const clean = s => s.normalize('NFC').replace(/\s+/g, ' ').trim();
  if ((live.examid && live.examid !== saved.id) ||
      (live.question && clean(live.question) !== clean(view.hint.title)) ||
      (live.skip != null && live.skip !== false && live.skip !== 'false') ||
      (typeof live.multi === 'boolean' && live.multi !== (view.hint.type === '1')) ||
      (live.showTime != null && saved.time != null && live.showTime !== saved.time)) return false;
  if (live.choices == null || live.choices.length === 0) return live.examid === saved.id;
  if (!Array.isArray(live.choices) || live.choices.length !== view.options.length) return false;
  const options = new Map(view.options.map(item => [clean(item.value), item.label]));
  for (const c of live.choices) {
    if (typeof c?.answer !== 'string') return false;
    const text = clean(c.answer), label = options.get(text);
    if (!label || (c.right_answer != null &&
        (![0, 1, '0', '1'].includes(c.right_answer) || saved.labels.includes(label) !== (Number(c.right_answer) === 1)))) return false;
    options.delete(text);
  }
  return options.size === 0;
}

// Match only the question currently shown by the native player. Map by text; packet and UI order may differ.
function huayiCoursewareAnswer(view, row) {
  if (view.cc || !row || typeof row.question !== 'string' || (row.skip !== false && row.skip !== 'false') ||
      (typeof row.multi === 'boolean' && row.multi !== (view.hint.type === '1')) ||
      !Array.isArray(row.choices) || row.choices.length !== view.options.length ||
      typeof row.examid !== 'string' || !row.examid.trim() || row.examid.length > 128 ||
      (row.showTime != null && (!Number.isSafeInteger(row.showTime) || row.showTime < 0))) return null;
  const clean = s => s.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (clean(row.question) !== clean(view.hint.title)) return null;
  const options = new Map(view.options.map(item => [clean(item.value), item.label]));
  const labels = [];
  for (const choice of row.choices) {
    if (typeof choice?.answer !== 'string' || ![0, 1, '0', '1'].includes(choice.right_answer)) return null;
    const key = clean(choice.answer);
    if (!options.has(key)) return null;
    if (Number(choice.right_answer) === 1) labels.push(options.get(key));
    options.delete(key);
  }
  if (options.size || (view.hint.type === '0' ? labels.length !== 1 : labels.length < 2)) return null;
  return { id: row.examid, time: row.showTime ?? null, labels: labels.sort() };
}
// HUAYI ADAPTER START
// Reference: dennischancs/fuck-huayi-video v2.30 course rows; v2.31 deadline countdown.
// Audited through v2.32; its Shenzhen submission retries are outside this adapter.
// Uses the site's existing links and displayed state; no player/prototype hooks.

function startHuayiAdapter(w, parseHints, createBillingClient, journal, validLicenseFormat, billingFetch) {
  const d = w.document;
  const huayiHelperView = {"version":"5.5.56.1101","courseStatusStyle":{"position":"fixed","right":"22px","top":"50%","transform":"translateY(-50%)","zIndex":"2147483647","minWidth":"205px","maxWidth":"360px","padding":"14px 16px","border":"0","borderRadius":"10px","color":"#fff","fontSize":"15px","lineHeight":"1.5","fontWeight":"600","whiteSpace":"normal","boxShadow":"0 5px 18px rgba(0,0,0,.25)","cursor":"pointer"},"examStatusStyle":{"position":"fixed","right":"18px","bottom":"18px","zIndex":"2147483647","padding":"10px 14px","color":"#fff","background":"#1677ff","borderRadius":"8px","fontSize":"14px","lineHeight":"1.5","boxShadow":"0 4px 14px rgba(0,0,0,.25)"},"dockStyle":"\n      #course-helper-dock { position:fixed;right:16px;top:72px;width:300px;max-width:calc(100vw - 24px);z-index:2147483647;color:#24334b;background:#f8fafc;border:1px solid #dce4ee;border-radius:18px;box-shadow:0 12px 40px #172b4d24;font:13px/1.6 system-ui,\"Microsoft YaHei\",sans-serif;overflow:hidden;text-align:left;color-scheme:light; }\n      #course-helper-dock, #course-helper-dock * { box-sizing:border-box; }\n      #course-helper-dock[hidden] { display:none!important; }\n      #course-helper-dock .helper-head { display:flex;align-items:center;justify-content:space-between;padding:14px 16px;background:#fff;border-bottom:1px solid #e8edf4; }\n      #course-helper-dock .helper-title { font-size:15px;font-weight:750;color:#14253f; }\n      #course-helper-dock .helper-subtitle { font-size:11px;color:#77869b;letter-spacing:.5px; }\n      #course-helper-dock button { font:inherit;cursor:pointer;transition:filter .15s; }\n      #course-helper-dock button:hover { filter:brightness(.95); }\n      #course-helper-dock button:focus-visible, #course-helper-dock input:focus-visible, #course-helper-dock summary:focus-visible { outline:2px solid #4f7cff;outline-offset:2px; }\n      #course-helper-dock [data-dock-toggle] { padding:5px 10px;background:#eef3fb;color:#466080;border:0;border-radius:8px;font-size:12px; }\n      #course-helper-dock .helper-body { padding:12px;max-height:calc(100dvh - 230px);overflow:auto;overscroll-behavior:contain; }\n      #course-helper-dock .helper-body[hidden] { display:none; }\n      #course-helper-dock .helper-status-slot:empty { display:none; }\n      #course-helper-dock .helper-status-slot:not(:empty)::before { content:'运行状态';display:block;font-size:11px;font-weight:650;color:#75839a;margin:0 0 7px 2px; }\n      #course-helper-dock .helper-status { position:static!important;transform:none!important;min-width:0!important;max-width:none!important;width:100%!important;margin:0 0 10px!important;padding:11px 13px!important;box-shadow:none!important;border:0!important;border-radius:10px!important;font-size:12px!important;line-height:1.7!important;white-space:pre-wrap!important;text-align:left!important;overflow-wrap:anywhere; }\n      #course-helper-dock .helper-pause-slot { padding:0 12px 12px;background:#f8fafc; }\n      #course-helper-dock .helper-pause-slot:empty { display:none; }\n      #course-helper-dock .helper-pause { position:static!important;min-width:0!important;width:100%!important;padding:10px 12px!important;border-radius:10px!important;font-size:13px!important;box-shadow:none!important; }\n      #course-helper-dock .helper-billing { position:static!important;width:auto!important;max-height:none!important;overflow:visible!important;background:#fff!important;color:#24334b!important;padding:12px!important;border:1px solid #e3eaf3!important;border-radius:12px!important;font:inherit!important; }\n      #course-helper-dock .helper-billing summary { cursor:pointer;font-weight:700;color:#264772;margin-bottom:10px; }\n      #course-helper-dock .helper-billing label { display:block;font-size:12px;color:#697a92; }\n      #course-helper-dock .helper-billing input { display:block;width:100%!important;margin:5px 0 10px;padding:9px 10px;background:#f8fafc;border:1px solid #dce4ef;border-radius:8px;color:#172b4d;font:inherit; }\n      #course-helper-dock .helper-billing div:has(>button) { display:flex;gap:7px;margin:7px 0; }\n      #course-helper-dock .helper-billing button { flex:1;padding:8px 5px;border:1px solid #dfe7f2;border-radius:8px;background:#f5f8fd;color:#425b7c;font-size:12px; }\n      #course-helper-dock [data-license-inline][hidden] { display:none!important; }\n      #course-helper-dock [data-exam-retry][hidden] { display:none!important; }\n      #course-helper-dock [data-receipt-more][hidden] { display:none!important; }\n      #course-helper-dock .helper-receipt { border-bottom:1px solid #edf0f5;padding:8px 0;font-size:11px;white-space:pre-wrap;overflow-wrap:anywhere; }\n      #course-helper-dock [data-receipt-list] { max-height:210px;overflow:auto; }\n      #course-helper-dock [data-billing-detail] { font-size:11px;color:#66758a;margin-top:8px; }\n      #course-helper-dock .helper-billing [data-new] { color:#a66825; }\n      #course-helper-dock .helper-billing button:disabled { opacity:.45;cursor:wait; }\n      #course-helper-dock small { display:block;color:#8995a8;font-size:11px;line-height:1.65;margin-top:10px; }\n      #course-helper-dock [data-billing-status] { background:#f0f5ff;border-radius:8px;padding:10px;margin-top:10px;font-size:12px;color:#416087;line-height:1.7; }\n      @media(max-width:600px) { #course-helper-dock { right:8px;top:12px;width:280px; } #course-helper-dock .helper-body { max-height:calc(100dvh - 160px); } }\n      /* Compact edition: open by default, manual collapse stays respected. */\n      #course-helper-dock { top:auto;bottom:16px;right:12px;width:260px;border-radius:12px;box-shadow:0 4px 18px #172b4d1a; }\n      #course-helper-dock[data-collapsed] { width:180px; }\n      #course-helper-dock .helper-head { padding:7px 9px;gap:7px;min-height:42px;border-bottom:0; }\n      #course-helper-dock .helper-title { font-size:12px;font-weight:650;white-space:nowrap; }\n      #course-helper-dock [data-dock-toggle] { padding:4px 7px;white-space:nowrap;font-size:11px; }\n      #course-helper-dock [data-dock-toggle][data-notice]::after { content:'';display:inline-block;width:5px;height:5px;background:#315fee;border-radius:50%;margin-left:3px;vertical-align:middle; }\n      #course-helper-dock .helper-pause-slot { padding:0;background:none;margin-left:auto; }\n      #course-helper-dock .helper-pause { padding:4px 8px!important;font-size:11px!important;border-radius:6px!important;white-space:nowrap;line-height:1.6!important;font-weight:500!important; }\n      #course-helper-dock .helper-body { padding:0 9px 9px;max-height:min(360px,calc(100dvh - 224px)); }\n      #course-helper-dock .helper-status-slot:not(:empty)::before { display:none; }\n      #course-helper-dock .helper-status { margin:0 0 7px!important;padding:7px 9px!important;font-size:11px!important;line-height:1.5!important;border-radius:7px!important;max-height:100px;overflow:auto; }\n      #course-helper-dock .helper-billing { padding:9px!important;border-radius:8px!important; }\n      #course-helper-dock .helper-billing summary { margin-bottom:6px;font-size:12px; }\n      #course-helper-dock .helper-billing input { padding:6px 8px;margin:4px 0 7px; }\n      #course-helper-dock .helper-billing button { padding:6px 4px; }\n      #course-helper-dock .helper-advanced { margin-top:7px;border-top:1px solid #edf0f5;padding-top:5px; }\n      #course-helper-dock .helper-advanced summary { color:#8995a8;font-size:11px;font-weight:400;margin:0; }\n      #course-helper-dock [data-billing-status] { background:transparent;padding:0;margin-top:7px;font-size:11px;max-height:110px;overflow:auto; }\n      #course-helper-dock small { margin-top:6px; }\n      @media(max-width:600px) { #course-helper-dock { right:8px;bottom:8px;top:auto; } }\n      #course-helper-dock > .helper-status-slot:not(:empty) { padding:0 9px 7px; }\n      #course-helper-dock .helper-status { cursor:pointer!important;margin-bottom:0!important; }\n      #course-helper-dock .helper-status::after { content:attr(data-action);display:block;font-size:10px;opacity:.8;margin-top:3px; }\n      #course-helper-dock .helper-payment-links { display:flex;gap:8px;margin:5px 9px 9px;padding:8px 0 0;border-top:1px solid #dce5f5; }\n      #course-helper-dock .helper-payment-links a { display:flex;align-items:center;justify-content:center;flex:1;min-width:0;min-height:42px;padding:9px 4px;border:1px solid #2759db;border-radius:8px;color:#fff;background:#2759db;box-shadow:0 2px 6px #2759db26;text-align:center;text-decoration:none;font-size:12px;font-weight:700;white-space:nowrap; }\n      #course-helper-dock .helper-payment-links a:hover { background:#1f49bc;box-shadow:0 3px 8px #2759db38; }\n      #course-helper-dock .helper-payment-links a:focus-visible { outline:2px solid #4f7cff;outline-offset:2px; }\n      #course-helper-dock .helper-payment-links [hidden], #course-helper-license-guide .guide-payment-links [hidden] { display:none!important; }\n      #course-helper-dock [data-dock-license-change] { margin:0 9px 8px;padding:4px 7px;border:1px solid #dfe7f2;border-radius:8px;background:#eef3fb;color:#425b7c;font-size:11px; }\n    ","dockMarkup":"<header class=\"helper-head\"><span class=\"helper-title\">学习助手</span><button type=\"button\" data-dock-toggle aria-expanded=\"true\" aria-controls=\"course-helper-body\">收起</button></header><div class=\"helper-status-slot\"></div><nav class=\"helper-payment-links\" aria-label=\"Token 服务\"><a data-token-service=\"new\" href=\"https://api.axetk.icu/payment-test/portal/#new\" target=\"_blank\" rel=\"noopener noreferrer\">获取 Token</a><a data-token-service=\"topup\" href=\"https://api.axetk.icu/payment-test/portal/#topup\" target=\"_blank\" rel=\"noopener noreferrer\" title=\"自动填入当前 Token，付款前请核对\">Token 充值</a></nav><button type=\"button\" data-dock-license-change>更换 Token</button><div id=\"course-helper-body\" class=\"helper-body\"><div class=\"helper-billing-slot\"></div></div>","guideMarkup":"\n      <style>\n        #course-helper-license-guide { position:fixed;left:50%;top:50%;margin:0;transform:translate(-50%,-50%);width:360px;max-width:calc(100vw - 24px);max-height:calc(100dvh - 24px);overflow:auto;overscroll-behavior:contain;box-sizing:border-box;z-index:2147483647;padding:28px;background:#fff;color:#1e293b;border:1px solid #e2e8f0;border-radius:20px;box-shadow:0 24px 80px #0f172a29;font:14px/1.65 \"Microsoft YaHei\",\"PingFang SC\",system-ui,sans-serif;text-align:left;letter-spacing:0;color-scheme:light; }\n        #course-helper-license-guide::backdrop { background:#0f172a66;overflow:hidden;overscroll-behavior:contain;touch-action:none; }\n        #course-helper-license-guide * { box-sizing:border-box; }\n        #course-helper-license-guide .guide-eyebrow { margin:0 32px 6px 0;color:#64748b;font-size:12px;font-weight:500; }\n        #course-helper-license-guide h3 { margin:0 0 6px;color:#0f172a;font-size:28px;font-weight:700;line-height:1.3;letter-spacing:-.5px; }\n        #course-helper-license-guide p { margin:0;color:#64748b;font-size:12px;line-height:1.8; }\n        #course-helper-license-guide .guide-benefits { display:flex;flex-wrap:wrap;gap:4px 12px;margin:16px 0 22px;padding-bottom:18px;border-bottom:1px solid #eef2f6;color:#64748b;font-size:11px; }\n        #course-helper-license-guide form { margin:0; }\n        #course-helper-license-guide label { display:block;color:#1e293b;font-size:13px;font-weight:600; }\n        #course-helper-license-guide input { display:block;width:100%;min-width:0;height:48px;margin:8px 0 6px;padding:0 12px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;color:#1e293b;font:14px/1.5 \"Microsoft YaHei\",\"PingFang SC\",system-ui,sans-serif; }\n        #course-helper-license-guide input::placeholder { color:#94a3b8;font-size:12px; }\n        #course-helper-license-guide input:focus { border-color:#315fee;background:#fff; }\n        #course-helper-license-guide .guide-hint { margin:0 0 16px;color:#64748b;font-size:11px; }\n        #course-helper-license-guide .guide-service-hint { margin:0 0 10px;color:#64748b;font-size:11px; }\n        #course-helper-license-guide button { appearance:none;font:inherit;cursor:pointer; }\n        #course-helper-license-guide .guide-payment-links { display:flex;gap:10px;margin:0 0 12px;padding:0; }\n        #course-helper-license-guide .guide-payment-links a { display:flex;align-items:center;justify-content:center;flex:1;min-width:0;min-height:46px;padding:10px 6px;border:1px solid #c9d8ff;border-radius:10px;color:#2452d2;background:#eef3ff;text-align:center;text-decoration:none;font-size:14px;font-weight:700;white-space:nowrap; }\n        #course-helper-license-guide .guide-payment-links a:hover { border-color:#315fee;background:#e2ebff; }\n        #course-helper-license-guide [data-license-verify] { display:block;width:100%;min-height:48px;padding:10px 14px;border:1px solid #2759db;border-radius:10px;background:#2759db;color:#fff;font-size:14px;font-weight:700; }\n        #course-helper-license-guide [data-license-verify]:hover { background:#1f49bc; }\n        #course-helper-license-guide [data-license-later] { display:block;width:100%;margin:12px auto 0;padding:6px 8px;border:0;background:transparent;color:#64748b;font-size:12px; }\n        #course-helper-license-guide [data-license-later]:hover { color:#1e293b; }\n        #course-helper-license-guide [data-license-close] { position:absolute;right:16px;top:16px;width:30px;height:30px;padding:0;border:0;border-radius:8px;background:transparent;color:#64748b;font:22px/30px system-ui,sans-serif; }\n        #course-helper-license-guide [data-license-close]:hover { background:#f1f5f9; }\n        #course-helper-license-guide button:focus-visible, #course-helper-license-guide input:focus-visible, #course-helper-license-guide a:focus-visible { outline:2px solid #315fee;outline-offset:3px; }\n        #course-helper-license-guide [data-license-feedback] { margin-top:12px;padding:9px 11px;border:1px solid #fde4c4;border-radius:8px;background:#fff8eb;color:#975d17;font-size:12px;line-height:1.65;overflow-wrap:anywhere; }\n        #course-helper-license-guide [data-license-feedback]:empty { display:none; }\n        #course-helper-license-guide button:disabled, #course-helper-license-guide input:disabled { opacity:.55;cursor:wait; }\n        @media(max-width:400px) { #course-helper-license-guide { padding:24px 20px; } }\n      </style>\n      <button type=\"button\" data-license-close aria-label=\"关闭 Token 弹窗\">×</button>\n      <div class=\"guide-eyebrow\">课程助手</div>\n      <h3>Token</h3>\n      <p>验证 Token，即可使用查题服务。</p>\n      <div class=\"guide-benefits\"><span>验证使用权限</span><span>查询剩余次数</span><span>记录购买次数</span></div>\n      <form>\n        <label>你的 Token<input type=\"password\" data-license-entry autofocus autocomplete=\"off\" spellcheck=\"false\" placeholder=\"请粘贴完整的 Token\" aria-label=\"请输入 Token\" aria-describedby=\"course-helper-license-hint\"></label>\n        <p class=\"guide-hint\" id=\"course-helper-license-hint\">验证后保存在本机浏览器，无需每次输入。</p>\n        <p class=\"guide-service-hint\">购买后回来验证 Token，充值后点击“刷新余额”。</p>\n        <nav class=\"guide-payment-links\" aria-label=\"Token 服务\"><a data-token-service=\"new\" href=\"https://api.axetk.icu/payment-test/portal/#new\" target=\"_blank\" rel=\"noopener noreferrer\">获取 Token</a><a data-token-service=\"topup\" href=\"https://api.axetk.icu/payment-test/portal/#topup\" target=\"_blank\" rel=\"noopener noreferrer\" title=\"自动填入当前 Token，付款前请核对\">Token 充值</a></nav>\n        <button type=\"submit\" data-license-verify>验证 Token</button>\n        <button type=\"button\" data-license-later>稍后再说，继续浏览</button>\n      </form>\n      <div data-license-feedback role=\"status\" aria-live=\"polite\"></div>","billingMarkup":"<div>授权状态：<strong data-license-state>未授权</strong></div><div>剩余次数：<strong data-license-remaining>—</strong></div><div data-license-note style=\"font-size:11px;color:#a36020\"></div><div>Token：<span data-license-mask>未设置</span></div><div><button type=\"button\" data-balance>刷新余额</button></div><div data-billing-status style=\"white-space:pre-wrap;overflow-wrap:anywhere\">等待进入考试。</div><details class=\"helper-advanced\" data-exam-retry hidden><summary>重试与说明</summary><div><button type=\"button\" data-retry>原请求重试</button><button type=\"button\" data-new>新建收费请求</button></div><small>一道有效答案扣1次。答案不足时暂停，不自动重试。重试缓存丢失可能再次收费；新请求可能重复购买。</small></details><details class=\"helper-advanced\" data-general-details><summary>查询记录与详情</summary><div><button type=\"button\" data-receipt-refresh>核对账务 / 刷新记录</button><button type=\"button\" data-receipt-more hidden>更早记录</button></div><small data-receipt-note></small><div data-receipt-list></div><div data-billing-detail style=\"white-space:pre-wrap;overflow-wrap:anywhere\"></div><div><span>v5.5.56</span></div></details>","inlineMarkup":"<label>Token<input type=\"password\" data-license-inline-entry autocomplete=\"off\" spellcheck=\"false\" placeholder=\"请粘贴完整的 Token\" aria-label=\"面板Token\"></label><div><button type=\"submit\" data-license-save>保存</button></div>"};
  const hostOK = host => /(^|\.)91huayi\.com$/i.test(host);
  const billingOrigin = w.location.origin === 'https://cme28.91huayi.com';
  function pageKind(href) {
    const u = new URL(href);
    if (!hostOK(u.hostname)) return '';
    if (/^\/pages\/(course|cme)\.aspx$/i.test(u.pathname)) return 'list';
    if (/^\/pages\/face\.aspx$/i.test(u.pathname)) return 'face';
    if (/^\/course_ware\/course_ware(?:_polyv|_cc)?\.aspx$/i.test(u.pathname)) return 'video';
    if (/^\/pages\/exam\.aspx$/i.test(u.pathname)) return 'exam';
    if (/^\/pages\/exam_result\.aspx$/i.test(u.pathname)) return 'result';
    return '';
  }
  if (!hostOK(w.location.hostname) || w.top !== w.self || !pageKind(w.location.href)) return null;
  w.__courseHelperHuayi?.destroy();
  const documentAddEventListenerDescriptor = Object.getOwnPropertyDescriptor(d, 'addEventListener');
  const originalDocumentAddEventListener = d.addEventListener;
  let guardedDocumentAddEventListener = null;
  if (pageKind(w.location.href) === 'video') {
    const guarded = function (type, listener, options) {
      if (this === d && type === 'click' && typeof listener === 'function') {
        const source = Function.prototype.toString.call(listener);
        if (source.includes('isTrusted') &&
            (source.includes('closest') || source.includes('blockAbnormalPlugin'))) return;
      }
      return originalDocumentAddEventListener.call(this, type, listener, options);
    };
    try {
      Object.defineProperty(d, 'addEventListener', { configurable: true, writable: true, value: guarded });
      guardedDocumentAddEventListener = guarded;
    } catch {}
  }
  const key = 'course-helper.huayi.flow.v1';
  const text = el => String(el?.textContent || '').replace(/\s+/g, ' ').trim();
  const currentId = () => new URL(w.location.href).searchParams.get('cwid') || '';
  function courseURL(raw) {
    if (!raw || !/^(?:https?:|\.{0,2}\/|[\w-])/i.test(raw)) return null;
    try {
      const u = new URL(raw.replace(/&amp;/g, '&'), w.location.href);
      if (!['http:', 'https:'].includes(u.protocol) || u.origin !== w.location.origin ||
          u.username || u.password || pageKind(u.href) !== 'video' || !u.searchParams.get('cwid')) return null;
      return u;
    } catch { return null; }
  }
  function rowURL(row) {
    const candidates = [row.getAttribute('data-href'), row.getAttribute('href')];
    const inline = row.getAttribute('onclick') || '';
    const match = inline.match(/(?:window\.)?location(?:\.href)?\s*=\s*(['"])([^'"]+)\1/);
    if (match) candidates.push(match[2]);
    for (const link of row.querySelectorAll('a[href], [data-href], [onclick]')) {
      candidates.push(link.getAttribute('href'), link.getAttribute('data-href'));
      const m = (link.getAttribute('onclick') || '').match(/(?:window\.)?location(?:\.href)?\s*=\s*(['"])([^'"]+)\1/);
      if (m) candidates.push(m[2]);
    }
    return candidates.map(courseURL).find(Boolean) || null;
  }
  function rowStatus(row) {
    const values = [row.querySelector('[data-studystate]')?.getAttribute('data-studystate')];
    for (const el of row.querySelectorAll('.cw-status button, .cw-tag-row button, button, span, .status, .state, input.state_lis_btn')) {
      values.push(el.value || text(el));
    }
    if (values.some(value => String(value || '').trim() === '待考试')) return '待考试';
    for (const raw of values) {
      const value = String(raw || '').trim();
      if (['已完成', '学习中', '未学习'].includes(value)) return value;
      if (value === '立即学习') return '未学习';
      if (row.matches('li.state_cour_lis') && /^(?:待学习|开始学习|继续学习|去学习|未完成)$/.test(value)) return '未学习';
      if (/^学习中(?:\s|[（(\d])/.test(value)) return '学习中';
    }
    return '未知';
  }
  function readCourses() {
    const rows = [...d.querySelectorAll('.course[data-href], li.lis-inside-content, li.state_cour_lis')];
    for (const a of d.querySelectorAll('a[href*="course_ware"]')) {
      const row = a.closest('tr, li, .course-item');
      if (row && !rows.includes(row) && !rows.some(known => known.contains(row) || row.contains(known))) rows.push(row);
    }
    rows.sort((a, b) => a === b ? 0 : a.compareDocumentPosition(b) & w.Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
    const found = new Map();
    for (const row of rows) {
      const url = rowURL(row);
      if (!url) continue;
      const id = url.searchParams.get('cwid');
      const status = rowStatus(row);
      const pct = text(row).match(/(?:播放至[：:]\s*)?(\d+(?:\.\d+)?)\s*%/);
      const item = { id, url: url.href, status,
        title: text(row.querySelector('.cw-title-link strong, .course-item-title strong, .cw-title-text, h2, h3, .title, p.state_lis_text, strong')) || id,
        progress: pct ? Math.min(100, Number(pct[1])) : 0,
        current: row.classList.contains('current-playing') || !!row.querySelector('#top_play') };
      if (!found.has(id) || (found.get(id).status === '未知' && status !== '未知')) found.set(id, item);
    }
    return [...found.values()];
  }
  function parseQuestions() {
    const tables = [...d.querySelectorAll('table.tablestyle')].filter(table =>
      table.getClientRects().length && w.getComputedStyle(table).visibility === 'visible');
    if (!tables.length) return { hints: [], error: '' };
    const list = [], controls = [];
    for (const table of tables) {
      const title = text(table.querySelector('.q_name')).replace(/^\s*\d+\s*[、.．)）]\s*/, '');
      const inputs = [...table.querySelectorAll('input[type="radio"], input[type="checkbox"]')];
      if (!title || inputs.length < 2 || inputs.some(el => el.type !== inputs[0].type)) return { hints: [], error: '题目结构不完整' };
      const option = [], labels = new Set();
      for (let i = 0; i < inputs.length; i++) {
        const input = inputs[i];
        const labelEl = [...(input.labels || [])].find(el => table.contains(el)) || input.closest('label');
        const raw = text(labelEl);
        const prefix = raw.match(/^([A-Z])\s*[、.．:：)）]\s*/);
        const label = prefix ? prefix[1] : String.fromCharCode(65 + i);
        const value = prefix ? raw.slice(prefix[0].length).trim() : raw;
        if (!value || !/^[A-Z]$/.test(label) || labels.has(label)) return { hints: [], error: '选项结构不完整或标签重复' };
        labels.add(label); option.push({ [label]: value });
      }
      list.push({ title, type: inputs[0].type === 'checkbox' ? '1' : '0', option });
      controls.push(inputs);
    }
    const hints = parseHints({ data: { list } });
    return hints ? { hints, controls, error: '' } : { hints: [], error: '题目信息超出原题库格式限制' };
  }
  let saved = null;
  try {
    const raw = w.sessionStorage.getItem(key);
    if (raw && raw.length <= 200000) saved = JSON.parse(raw);
  } catch { /* Keep this page usable when storage is disabled/corrupt. */ }
  const validSaved = saved?.version === 1 && Date.now() - saved.at >= 0 && Date.now() - saved.at < 86400000 &&
    Array.isArray(saved.items) && saved.items.length <= 500 && saved.items.every(item => item && typeof item.id === 'string' &&
      typeof item.title === 'string' && ['未学习', '学习中', '已完成', '待考试', '未知'].includes(item.status) &&
      courseURL(item.url)?.searchParams.get('cwid') === item.id);
  let items = validSaved ? saved.items : [];
  let enabled = validSaved && saved.enabled === true;
  let hasRun = false, pendingExam = null, examNavigationTimer = null, platformBlockMessage = '';
  let home = validSaved && typeof saved.home === 'string' ? saved.home : '';
  let scope = validSaved && typeof saved.scope === 'string' ? saved.scope : '';
  let pausedByUser = validSaved && saved.pausedByUser === true;
  let passedCourse = validSaved && typeof saved.passedCourse === 'string' ? saved.passedCourse : '';
  const cid = new URL(w.location.href).searchParams.get('cid') || '';
  if ((cid && scope && cid !== scope) || (currentId() && items.length && !items.some(item => item.id === currentId()))) {
    items = []; enabled = false; home = ''; scope = '';
    pausedByUser = false; passedCourse = '';
  }
  let panel = null, statusEl = null, observer = null, tokenGuide = null;
  let readingTabAuthorization = false;
  let videoAuthorization = null, pendingVideoStart = null, mediaPlayIntent = null;
  let navigationEpoch = 0;
  let timer = null, scheduled = null, alive = true, navigating = false, busy = false;
  let listRefreshTimer = null, userActivityTimer = null;
  const userActivityBurstTimers = new Set();
  let pageAway = false, frozen = false, restoreWatchers = false, recoveryQueued = false, activeVideo = null, recoveryVideo = null;
  let backgroundTitle = null, localRtc = null, rtcRetryAt = 0, rtcFailures = 0;
  let waitSince = null, completedSince = null, startAt = Date.now(), hints = [], questionError = '', epoch = 0;
  let examActionPending = false, paid = null, checkAutoExam = null, examStatusMessage = '';
  let examPaused = false, resumeExamFill = null, examSubmission = null, statusColor = '';
  const diagnosticRecords = [];
  let diagnosticBilling = () => ({ licensed: false, remainingSnapshot: null });
  const diagnosticExport = createDiagnosticExporter(w,
    () => alive && !pageAway && d.visibilityState !== 'hidden' && pageKind(w.location.href),
    () => {
      const page = pageKind(w.location.href), time = new Date().toISOString();
      return {
        filename: 'course-helper-diagnostic-v' + SCRIPT_VERSION + '-' + time.replace(/[:.]/g, '-') + '.txt',
        data: { version: SCRIPT_VERSION, scriptVersion: SCRIPT_VERSION, platform: 'huayi_cme', time, page,
          runtime: { origin: w.location.origin, billingOrigin },
          paused: page === 'exam' ? examPaused : !enabled, ...diagnosticBilling(),
          queryPending: examActionPending, trackingAvailable: !journal.unavailable,
          media: diagnosticMedia(currentVideo()), records: diagnosticRecords }
      };
    });
  const bound = new Map();
  const playTried = new WeakSet();
  const playAttempts = new WeakMap();
  const videoContexts = new WeakMap();
  const completedVideos = new WeakMap();
  let videoPauseTimer = null, reminderRecovery = null, mediaPauseIntent = null, buffering = null;
  let loginExpired = false, loginObserver = null;
  let popupQuestionPlayer = null, popupQuestionReplacement = null, popupQuestionDescriptor = null;
  let coursewareBatch = null;
  let popupInteractionBlocked = false, popupInteractionValue;
  const loginExpiredMessage = '华医登录已失效，自动流程已暂停。请重新登录后刷新本页。';
  function videoContext(video, reload = false) {
    if (!video) return null;
    const source = video.currentSrc || video.src || '';
    const requestedSource = video.src || '', href = w.location.href;
    let context = videoContexts.get(video);
    const changed = !context || reload || context.source !== source || context.requestedSource !== requestedSource;
    if (changed || context.href !== href) {
      context = { source, requestedSource, href };
      videoContexts.set(video, context);
      if (changed) playTried.delete(video);
      playAttempts.delete(video);
    }
    return context;
  }
  function save() {
    try { w.sessionStorage.setItem(key, JSON.stringify({ version: 1, at: Date.now(), enabled, home, scope, items,
      pausedByUser, passedCourse })); } catch { /* memory only */ }
  }
  function say(message, color = '#1677ff') {
    if (!statusEl) return;
    if (loginExpired) { message = loginExpiredMessage; color = '#c0392b'; }
    else if (platformBlockMessage) { message = platformBlockMessage; color = '#c0392b'; }
    if (statusEl.textContent !== message) {
      recordDiagnosticStatus(diagnosticRecords, message);
      statusEl.textContent = message;
    }
    const kind = pageKind(w.location.href);
    const action = loginExpired || platformBlockMessage || !statusEl.onclick ? '' : kind === 'exam' ? (examPaused ? '点击继续' : '点击暂停') :
      enabled ? '点击暂停' : pausedByUser ? '点击继续' : '点击开始';
    if (statusEl.dataset.action !== action) statusEl.dataset.action = action;
    if (statusEl.title !== action) statusEl.title = action;
    const label = action ? `${message}，${action}` : message;
    if (statusEl.getAttribute('aria-label') !== label) statusEl.setAttribute('aria-label', label);
    const background = !loginExpired && !platformBlockMessage && (kind === 'exam' ? examPaused : pausedByUser) ? '#666' : color;
    if (statusColor !== background) { statusColor = background; statusEl.style.background = background; }
  }
  function examBatch(parsed) {
    const params = new URL(w.location.href).searchParams;
    const field = ['cwrid', 'cwid'].find(name => params.has(name));
    const id = field && params.get(field);
    if (!id || !/^[\w-]{1,100}$/.test(id) || params.getAll(field).length !== 1) return null;
    const questionHints = parsed.hints.map(question => ({
      title: question.title,
      type: question.type,
      option: question.option.map(option => Object.values(option)[0]).sort().map((value, index) =>
        ({ [String.fromCharCode(65 + index)]: value }))
    })).sort((a, b) => {
      const first = JSON.stringify(a), second = JSON.stringify(b);
      return first < second ? -1 : first > second ? 1 : 0;
    });
    // The existing API requires a member field. Bank-only queries are scoped by the billing Token.
    return { memberId: 'huayi-bank', coursesId: `huayi-${field}-${id}`, sourcePlatform: 'huayi_cme', questionHints };
  }
  function matchText(value) { return value.normalize('NFKC').replace(/\s+/g, ''); }
  function fillExam(result, parsed, stillCurrent) {
    const questionKey = question => JSON.stringify([question.type, matchText(question.title)]);
    const answers = new Map();
    for (const answer of result.questions) {
      const key = questionKey(answer);
      answers.set(key, answers.has(key) ? null : answer.answer_values);
    }
    const keys = parsed.hints.map(questionKey);
    let filled = 0;
    for (const [index, question] of parsed.hints.entries()) {
      const key = keys[index], values = answers.get(key);
      if (!values || keys.indexOf(key) !== keys.lastIndexOf(key) || (question.type !== '1' && values.length !== 1)) continue;
      const options = question.option.map(option => matchText(Object.values(option)[0]));
      const selected = values.map(matchText).map(value =>
        value && options.indexOf(value) === options.lastIndexOf(value) ? options.indexOf(value) : -1);
      if (selected.includes(-1) || new Set(selected).size !== selected.length) continue;
      const inputs = parsed.controls[index];
      if (inputs.some(input => !input.isConnected || input.matches(':disabled'))) continue;
      for (const [i, input] of inputs.entries()) {
        const wanted = selected.includes(i);
        if ((question.type !== '1' && !wanted) || input.checked === wanted) continue;
        if (!stillCurrent() || !input.isConnected || input.matches(':disabled')) return filled;
        try { input.click(); } catch { return filled; }
      }
      if (inputs.every((input, i) => input.isConnected && input.checked === selected.includes(i))) filled++;
    }
    return filled;
  }
  function mountBilling(container, isExam, showGuide) {
    const billing = d.createElement('div');
    const shared = createSharedLicenseStore(validLicenseFormat);
    billing.className = 'helper-billing';
    billing.innerHTML = huayiHelperView.billingMarkup;
    billing.querySelector('[data-exam-retry]').hidden = !isExam;
    const inline = d.createElement('form');
    inline.setAttribute('data-license-inline', '');
    inline.style.marginTop = '8px';
    inline.innerHTML = huayiHelperView.inlineMarkup;
    billing.querySelector('[data-license-note]').after(inline);
    const details = billing.querySelector('[data-general-details]');
    billing.querySelector('[data-license-mask]').parentElement.remove();
    const masked = d.createElement('div');
    masked.innerHTML = 'Token：<span data-license-mask>未设置</span>';
    details.querySelector('summary').after(masked);
    container.append(billing);
    const button = billing.querySelector('[data-retry]');
    const repurchase = billing.querySelector('[data-new]');
    const change = panel.querySelector('[data-dock-license-change]');
    const refresh = billing.querySelector('[data-balance]');
    const status = billing.querySelector('[data-billing-status]');
    status.textContent = isExam ? '等待本场查询。' : '等待进入考试。';
    if (!w.isSecureContext || (isExam && (!w.crypto?.subtle || !w.crypto?.randomUUID))) {
      change.disabled = true;
      if (button) button.disabled = true;
      status.textContent = '请通过 HTTPS 打开华医页面。';
      return;
    }
    const tabStorageAvailable = typeof GM_getTab === 'function' && typeof GM_saveTab === 'function';
    const dialog = d.createElement('dialog');
    tokenGuide = dialog;
    dialog.id = 'course-helper-license-guide';
    dialog.classList.add('notranslate');
    dialog.setAttribute('translate', 'no');
    dialog.setAttribute('aria-label', 'Token');
    dialog.innerHTML = huayiHelperView.guideMarkup;
    for (const event of ['click', 'change', 'input', 'keydown']) dialog.addEventListener(event, e => e.stopPropagation());
    d.body.append(dialog);
    const token = dialog.querySelector('input');
    const verifyButton = dialog.querySelector('[data-license-verify]');
    const feedback = dialog.querySelector('[data-license-feedback]');
    const nativeBillingFetch = w.fetch.bind(w);
    const client = createBillingClient(tokenBalanceTransport(
      billingFetch || nativeBillingFetch, billingFetch ? nativeBillingFetch : null), () => w.crypto.randomUUID());
    const tabKey = 'course-helper.huayi.authorization';
    let verifiedKey = '', remaining = null, checking = false;
    diagnosticBilling = () => ({ licensed: !!verifiedKey, remainingSnapshot: remaining });
    let lastVerifyTime = 0, fromShared = false;
    let autoAuthorization = null, autoUsed = false, stableBatch = '', stableSince = 0;
    let repurchaseOffer = null;
    let returnFocus, scrollState;
    let receipts = { key: '', rows: [], cursor: null, busy: false, nextReadAt: 0, message: '' };
    function readTab() {
      return new Promise(resolve => {
        const timeout = w.setTimeout(() => resolve(null), 1500);
        try {
          GM_getTab(tab => {
            w.clearTimeout(timeout);
            resolve(tab && typeof tab === 'object' ? tab : null);
          });
        } catch { w.clearTimeout(timeout); resolve(null); }
      });
    }
    async function saveTabAuthorization(licenseKey) {
      if (!tabStorageAvailable) return false;
      const href = w.location.href, requestEpoch = epoch, requestNavigationEpoch = navigationEpoch;
      const current = () => alive && (!videoAuthorization ||
        (requestEpoch === epoch && requestNavigationEpoch === navigationEpoch && href === w.location.href));
      const tab = await readTab();
      if (!tab || !current()) return false;
      const origin = w.location.origin;
      const expires = Date.now() + 2 * 60 * 60 * 1000;
      try {
        await GM_saveTab({ ...tab, [tabKey]: { licenseKey, origin, expires } });
        if (!current()) return false;
        const saved = (await readTab())?.[tabKey];
        return current() && saved?.origin === origin && saved.licenseKey === licenseKey && saved.expires === expires;
      } catch { return false; }
    }
    async function forgetRejectedAuthorization(licenseKey) {
      verifiedKey = '';
      remaining = null;
      shared?.clear(licenseKey);
      if (!tabStorageAvailable) return;
      const tab = await readTab();
      if (tab?.[tabKey]?.licenseKey !== licenseKey || tab[tabKey].origin !== w.location.origin) return;
      delete tab[tabKey];
      try { await GM_saveTab(tab); } catch { /* The server still rejects this Token. */ }
    }
    function armExam() {
      autoUsed = false;
      autoAuthorization = { href: w.location.href, epoch };
      stableBatch = '';
    }
    function renderBilling() {
      if (receipts.key !== verifiedKey) renderReceipts();
      const busy = checking || examActionPending || readingTabAuthorization || receipts.busy;
      billing.querySelector('[data-license-state]').textContent = verifiedKey ? '正常' : '未授权';
      billing.querySelector('[data-license-remaining]').textContent = remaining ?? '—';
      billing.querySelector('[data-license-mask]').textContent = verifiedKey ? `${verifiedKey.slice(0, 4)}-****-****-${verifiedKey.slice(-4)}` : '未设置';
      billing.querySelector('[data-license-note]').textContent = verifiedKey && remaining === 0 ? '授权次数不足，请充值。' : '';
      inline.hidden = !!verifiedKey;
      if (verifiedKey) inline.querySelector('input').value = '';
      for (const root of [panel, dialog]) root.querySelector('[data-token-service="new"]').hidden = !!verifiedKey;
      for (const el of billing.querySelectorAll('button, input')) el.disabled = busy;
      change.disabled = busy;
      verifyButton.disabled = token.disabled = checking;
    }
    function openGuide() {
      if (dialog.open || checking || examActionPending || readingTabAuthorization) return;
      if (videoAuthorization && (enabled || currentVideo()?.paused === false)) {
        const video = currentVideo();
        stop('请先完成 Token 验证。');
        pendingVideoStart = { video, context: videoContext(video), href: w.location.href, navigationEpoch };
      }
      feedback.textContent = '';
      returnFocus = d.activeElement;
      scrollState = { x: w.scrollX, y: w.scrollY, styles: [d.documentElement, d.body].map(node => [node,
        ['overflow-x', 'overflow-y'].map(name => [name, node.style.getPropertyValue(name), node.style.getPropertyPriority(name)])]) };
      for (const [node] of scrollState.styles) node.style.setProperty('overflow', 'hidden', 'important');
      panel.hidden = true;
      dialog.showModal();
      token.focus({ preventScroll: true });
    }
    function closeGuide() { if (!checking) dialog.close(); }
    function showBilling(message, state = 'working') {
      billing.querySelector('[data-billing-detail]').textContent = message;
      const brief = message.split('\n').filter(line => !/^requestId:|^余额快照：/.test(line)).slice(0, 2).join('\n');
      if (status.textContent !== brief && panel.hasAttribute('data-collapsed')) {
        panel.querySelector('[data-dock-toggle]').setAttribute('data-notice', '');
      }
      status.textContent = brief;
      status.dataset.state = state;
      if (isExam) {
        examStatusMessage = message;
        if (!examPaused) say(message);
      }
    }
    async function checkBalance(candidate, authorizing) {
      if (checking || examActionPending || !alive || !validLicenseFormat(candidate)) {
        if (authorizing && !checking) feedback.textContent = '请输入有效的题库 Token。';
        return;
      }
      const href = w.location.href, requestEpoch = epoch, requestNavigationEpoch = navigationEpoch;
      checking = true;
      renderBilling();
      if (authorizing) feedback.textContent = '正在验证 Token…';
      else showBilling('正在刷新余额…');
      try {
        const result = await client.balance(candidate);
        if (!alive || requestEpoch !== epoch || href !== w.location.href || (videoAuthorization && requestNavigationEpoch !== navigationEpoch)) return;
        remaining = result.remaining;
        if (authorizing) {
          lastVerifyTime = Date.now();
          const linked = shared?.save(candidate, remaining, lastVerifyTime, 'bind') === true;
          const saved = linked || await saveTabAuthorization(candidate);
          if (!alive || requestEpoch !== epoch || href !== w.location.href || (videoAuthorization && requestNavigationEpoch !== navigationEpoch)) return;
          verifiedKey = candidate;
          fromShared = linked;
          token.value = '';
          dialog.close();
          if (isExam) {
            armExam();
            showBilling(remaining === 0 ? tokenVerificationMessages('INSUFFICIENT_BALANCE') : 'Token 验证成功，题目就绪后自动查题。');
          } else if (remaining === 0) showBilling(tokenVerificationMessages('INSUFFICIENT_BALANCE'));
          else showBilling(`Token 验证成功，剩余 ${remaining} 次。` +
            (linked ? '华医和河南平台将共用此 Token。' : saved ? '同一标签页进入考试时将自动沿用。' :
              '当前环境无法跨页沿用，进入考试后请重新验证。'), 'success');
        } else {
          shared?.save(candidate, remaining, Date.now(), 'balance');
          showBilling(remaining === 0 ? tokenVerificationMessages('INSUFFICIENT_BALANCE') : `余额已刷新，剩余 ${remaining} 次。`, remaining === 0 ? 'warning' : 'success');
        }
      } catch (error) {
        const message = tokenVerificationMessages(error.message);
        if (authorizing) feedback.textContent = message;
        else if (alive && requestEpoch === epoch && href === w.location.href && (!videoAuthorization || requestNavigationEpoch === navigationEpoch)) {
          if (['INVALID_LICENSE', 'LICENSE_DISABLED'].includes(error.message)) {
            await forgetRejectedAuthorization(candidate);
          }
          showBilling(message, 'warning');
        }
      } finally {
        checking = false;
        renderBilling();
        if (videoAuthorization) {
          if (authorizing && (requestEpoch !== epoch || href !== w.location.href || requestNavigationEpoch !== navigationEpoch)) {
            feedback.textContent = '页面或播放状态已变化，请重新验证 Token。';
          }
          finishVideoAuthorization();
        }
      }
    }
    for (const form of [dialog.querySelector('form'), inline]) {
      form.onsubmit = event => event.preventDefault();
      form.querySelector('button[type="submit"]').onclick = event => {
        event.preventDefault();
        if (event.isTrusted) void checkBalance(form.querySelector('input').value.trim(), true);
      };
    }
    dialog.querySelector('[data-license-close]').onclick = closeGuide;
    dialog.querySelector('[data-license-later]').onclick = closeGuide;
    dialog.addEventListener('cancel', event => { event.preventDefault(); closeGuide(); });
    dialog.addEventListener('close', () => {
      token.value = '';
      if (scrollState) {
        for (const [node, properties] of scrollState.styles) for (const [name, value, priority] of properties) {
          if (value) node.style.setProperty(name, value, priority);
          else node.style.removeProperty(name);
        }
        w.scrollTo(scrollState.x, scrollState.y);
        scrollState = null;
      }
      panel.hidden = false;
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
      returnFocus = null;
      if (videoAuthorization && !verifiedKey && pendingVideoStart) pauseByUser('未绑定 Token，自动流程已暂停。');
      if (!isExam) tick();
      else examSubmission?.scheduleCheck();
    });
    change.onclick = async event => {
      if (!event.isTrusted || !w.confirm('确认更换Token？')) return;
      if (verifiedKey) await forgetRejectedAuthorization(verifiedKey);
      autoAuthorization = null;
      paid = null;
      resumeExamFill = null;
      renderBilling();
      openGuide();
    };
    refresh.onclick = event => {
      if (!event.isTrusted) return;
      canUseBinding(verifiedKey);
      if (verifiedKey) void checkBalance(verifiedKey, false);
      else openGuide();
    };
    for (const root of [panel, dialog]) root.querySelector('[data-token-service="topup"]').onclick = event => {
      const candidate = (root === dialog ? token : inline.querySelector('input')).value.trim() || verifiedKey;
      if (!validLicenseFormat(candidate)) return;
      event.preventDefault();
      const url = new URL(event.currentTarget.href);
      url.hash = `topup?token=${encodeURIComponent(candidate)}`;
      w.open(url.href, '_blank', 'noopener,noreferrer');
    };
    async function initializeGuide() {
      const binding = shared?.read();
      if (binding) {
        verifiedKey = binding.licenseKey;
        lastVerifyTime = binding.lastVerifyTime;
        fromShared = true;
        if (isExam) armExam();
        else remaining = binding.remaining;
        showBilling(isExam ? '已沿用绑定的 Token，题目就绪后自动查题。' : '已沿用绑定的 Token。', 'success');
        renderBilling();
        return;
      }
      if (binding === null || !tabStorageAvailable) { if (showGuide) openGuide(); return; }
      const href = w.location.href, requestNavigationEpoch = navigationEpoch;
      readingTabAuthorization = true;
      renderBilling();
      const record = (await readTab())?.[tabKey];
      if (!alive || href !== w.location.href || (videoAuthorization && requestNavigationEpoch !== navigationEpoch)) { readingTabAuthorization = false; return; }
      if (record?.origin === w.location.origin && Number.isFinite(record.expires) &&
          record.expires > Date.now() && typeof record.licenseKey === 'string' &&
          validLicenseFormat(record.licenseKey)) {
        verifiedKey = record.licenseKey;
        if (shared) {
          try {
            const balance = await client.balance(verifiedKey);
            if (!alive || href !== w.location.href || (videoAuthorization && requestNavigationEpoch !== navigationEpoch)) {
              if (videoAuthorization) verifiedKey = '';
              return;
            }
            lastVerifyTime = Date.now();
            fromShared = shared.save(verifiedKey, balance.remaining, lastVerifyTime, 'migrate');
            if (!isExam) remaining = balance.remaining;
          } catch (error) {
            if (videoAuthorization && (!alive || href !== w.location.href || requestNavigationEpoch !== navigationEpoch)) {
              verifiedKey = '';
              return;
            }
            if (['INVALID_LICENSE', 'LICENSE_DISABLED'].includes(error.message)) {
              await forgetRejectedAuthorization(verifiedKey);
            } else verifiedKey = '';
            readingTabAuthorization = false;
            if (showGuide) openGuide();
            renderBilling(); return;
          } finally { readingTabAuthorization = false; }
        }
        if (isExam) armExam();
        showBilling(isExam ? '已沿用本标签页验证的 Token，题目就绪后自动查题。' : '已沿用本标签页验证的 Token。', 'success');
      } else {
        readingTabAuthorization = false;
        if (showGuide) openGuide();
      }
      readingTabAuthorization = false;
      renderBilling();
      tick();
    }
    function renderReceipts() {
      if (receipts.key !== verifiedKey) receipts = { key: verifiedKey, rows: [], cursor: null, busy: false, nextReadAt: 0, message: '' };
      billing.querySelector('[data-receipt-note]').textContent = receipts.message || '服务端账务记录；核对不扣费。';
      billing.querySelector('[data-receipt-more]').hidden = !receipts.cursor;
      const fragment = d.createDocumentFragment();
      const labels = { success: '成功', failed: '失败（本次未扣费）', processing: '处理中 · 待确认', unknown: '结果待确认' };
      const localRows = journal.read();
      for (const row of receipts.rows) {
        const item = d.createElement('div'); item.className = 'helper-receipt';
        const title = d.createElement('strong');
        title.textContent = localRows.find(record => record.requestId === row.requestId)?.title || '其他页面的查询';
        const summary = d.createElement('div');
        summary.textContent = `${new Date(row.createdAt).toLocaleString('zh-CN', { hour12: false })} · ${labels[row.status]}${row.archived ? '（历史扣费）' : ''}\n返回 ${row.questionCount} 题 · 扣 ${row.charged} 次`;
        const id = d.createElement('small'); id.textContent = `请求编号：${row.requestId}`;
        item.append(title, summary, id); fragment.append(item);
      }
      billing.querySelector('[data-receipt-list]').replaceChildren(fragment);
    }
    async function refreshReceipts(more = false) {
      if (receipts.busy || checking || examActionPending) return;
      if (!verifiedKey) { openGuide(); return; }
      if (!canUseBinding(verifiedKey)) return;
      renderReceipts();
      if (Date.now() < receipts.nextReadAt) {
        receipts.message = '记录刚刚读取过，请稍后再刷新。'; renderReceipts(); return;
      }
      const key = verifiedKey;
      receipts.busy = true; receipts.message = '正在读取服务端账务…'; renderReceipts(); renderBilling();
      try {
        const data = await client.receipts(key, null, more ? receipts.cursor : null);
        if (!alive || verifiedKey !== key || !canUseBinding(key)) return;
        receipts.rows = more ? [...receipts.rows, ...data.items].slice(-100) : data.items;
        receipts.cursor = data.nextCursor;
        receipts.message = data.items.length ? '以下为服务端账务；余额已同步。' : '暂未查到记录，不代表进行中的请求未扣费。';
        remaining = data.remaining;
        shared?.save(key, remaining, lastVerifyTime, 'balance');
      } catch (error) {
        receipts.message = error.message === 'RATE_LIMITED' ? '请求较频繁，请一分钟后再核对。' : '账务暂时无法确认，请稍后核对，不要重复购买。';
      } finally {
        receipts.busy = false; receipts.nextReadAt = Date.now() + 30000;
        if (alive) { renderReceipts(); renderBilling(); }
      }
    }
    billing.querySelector('[data-receipt-refresh]').onclick = () => void refreshReceipts();
    billing.querySelector('[data-receipt-more]').onclick = () => void refreshReceipts(true);
    const digest = async value => Array.from(new Uint8Array(await w.crypto.subtle.digest(
      'SHA-256', new TextEncoder().encode(value))), byte => byte.toString(16).padStart(2, '0')).join('');
    function canUseBinding(licenseKey) {
      const current = shared?.read();
      if ((!fromShared && current === undefined) || current?.licenseKey === licenseKey) return true;
      autoAuthorization = null;
      repurchaseOffer = null;
      paid = null;
      verifiedKey = current?.licenseKey ?? '';
      lastVerifyTime = current?.lastVerifyTime ?? 0;
      remaining = current?.remaining ?? null;
      fromShared = !!current;
      renderReceipts();
      renderBilling();
      showBilling(current ? '已更新共享 Token，请核对后再点击查题。' : '共享 Token 已清除，请重新验证。', 'warning');
      return false;
    }
    let classroom = null;
    function coursewareAnswer(view) {
      if (view.cc || !/\/course_ware_polyv\.aspx$/i.test(w.location.pathname)) return null;
      try {
        const player = w.player, ask = player?.HTML5?.ask;
        const live = ask?.currentData?.[0], active = ask?.el?.dom?.[0];
        if (live && active && active !== view.box && !active.contains(view.box) && !view.box.contains(active)) return null;
        const batch = coursewareBatch, context = videoContext(currentVideo());
        if (!batch) return huayiCoursewareAnswer(view, live);
        if (!context || batch.player !== player || batch.href !== w.location.href ||
            (batch.context && batch.context !== context)) return null;
        // A preload can arrive before the first video element is attached.
        batch.context = context;
        let saved = null;
        for (const row of batch.rows) {
          const answer = huayiCoursewareAnswer(view, row);
          if (!answer) continue;
          if (saved) return null;
          saved = answer;
        }
        if (!saved) return huayiCoursewareAnswer(view, live);
        // Timing can disappear when a player makes a question immediately visible.
        // A contradictory live question, option or answer must still veto a saved match.
        return huayiActiveMatches(view, live, saved) ? saved : null;
      } catch { return null; }
    }
    function sameCourseware(state, view) {
      const current = coursewareAnswer(view);
      return !state.courseware ? !current : current?.id === state.courseware.id && current.time === state.courseware.time &&
        current.labels.join() === state.courseware.labels.join();
    }
    function classroomCurrent(state) {
      return classroom === state && alive && enabled && !pausedByUser && !pageAway && !frozen && !navigating &&
        !loginExpired && !platformBlockMessage && !dialog.open && epoch === state.epoch && w.location.href === state.href &&
        currentVideo() === state.video && videoContext(state.video) === state.context &&
        verifiedKey === state.token && canUseBinding(state.token);
    }
    function stopClassroom(state, message) {
      state.trial = null;
      state.phase = 'manual';
      state.message = message;
      if (classroom === state && enabled && alive) { say(message); showBilling(message, 'warning'); }
    }
    function readyQuestion(state) {
      if (!classroomCurrent(state) || state.phase !== 'query') return null;
      const current = classroomAction();
      return current?.quiz?.key === state.key && current.quiz.box === state.box ? current.quiz : null;
    }
    function waitForManualAnswer(state, at) {
      state.missedAt = at;
      stopClassroom(state, '课堂题库未命中，未扣次，请手动作答。平台判对后免费送审。');
      return state.message;
    }
    function captureManualSubmit(state, event) {
      if (!event.isTrusted || !state.missedAt || state.phase !== 'manual' || state.reviewSent ||
          state.job?.classroomMiss !== true || !classroomCurrent(state) || !canUseBinding(state.token) ||
          Date.now() - state.missedAt >= 86400000) return;
      const view = classroomAction()?.quiz;
      if (!view || view.box !== state.box || event.currentTarget !== state.box || view.cc !== state.cc ||
          view.key !== state.key || !view.submit.contains(event.target)) return;
      // The native player may remove the choices synchronously during its click handler.
      const labels = view.options.filter(item => item.checked()).map(item => item.label).sort();
      if (!labels.length || (state.hint.type === '0' && labels.length !== 1)) return;
      state.freeLabels = labels;
      state.phase = 'submitted';
      state.since = Date.now();
      state.message = '已手动提交，等待平台判定。';
    }
    async function askClassroom(state) {
      const context = { memberId: 'huayi-classroom', coursesId: 'huayi-classroom-' + currentId(),
        sourcePlatform: 'huayi_cme', questionHints: [state.hint] };
      let identity, job, previous;
      state.phase = 'query';
      state.message = '正在核对当前课堂题…';
      examActionPending = true;
      renderBilling();
      try {
        const owner = await digest(state.token);
        const scope = await digest(JSON.stringify([owner, w.location.origin, context]));
        const view = readyQuestion(state);
        if (!view || view.options.some(item => item.checked())) return stopClassroom(state, '课堂问答已变化，请手动作答。');
        state.courseware = coursewareAnswer(view);
        identity = { owner, scope, title: state.courseware ? '华医课件答题' : '华医课堂问答' };
        previous = journal.find(scope);
        if (previous && !['success','failed'].includes(previous.state))
          return stopClassroom(state, '本题已有未确认的查询，请核对账务后手动作答。');
        if (previous?.state === 'failed') {
          if (previous.title !== '华医课堂题库未命中' || previous.cost !== 0 || previous.owner !== owner)
            return stopClassroom(state, '本题上次查题失败，请手动作答。');
          // Exact scope only. The server rechecks the original miss, question, owner and age.
          state.courseware = null;
          state.job = { context, licenseKey: state.token, requestId: previous.requestId, classroomMiss: true };
          return waitForManualAnswer(state, previous.at);
        }
        if (previous && (state.courseware || previous.title !== '华医课堂问答'))
          return stopClassroom(state, '本题已有扣次记录，请手动核对，不再自动提交。');
        job = client.makeJob(context, state.token);
        if (previous) job.requestId = previous.requestId;
        if (!journal.begin({ ...identity, requestId: job.requestId }, previous)) {
          job = null;
          return stopClassroom(state, '无法保存课堂查题编号，未发起查询，请手动作答。');
        }
        state.job = job;
        state.message = state.courseware ? '已匹配课件答案，正在核对本题 1 次扣费。' : '课件未提供明确答案，正在查题库，命中扣 1 次。';
        const result = state.courseware ? await client.chargeClassroom(job, state.courseware.labels) : await client.query(job);
        state.receipt = { ...identity, requestId: job.requestId, state: 'success', count: result.questionCount,
          cost: result.charged || result.originalCharged };
        journal.put(state.receipt);
        const fresh = readyQuestion(state);
        if (!fresh) {
          if (state.phase === 'query') stopClassroom(state, '答题扣次已确认，但页面已变化，请手动核对。');
          return;
        }
        if (result.charged > 0) {
          remaining = result.remaining;
          shared?.save(state.token, remaining, lastVerifyTime, 'balance');
        }
        if (!sameCourseware(state, fresh))
          return stopClassroom(state, '课件题目或答案已变化，请核对账务并手动作答。');
        if (state.courseware) {
          state.labels = state.courseware.labels;
          state.phase = 'ready';
          state.message = result.charged ? '使用课件答案，本题已扣 1 次。' : '已核对课件答题记录，未重复扣费。';
          showBilling(state.message, 'success');
          return;
        }
        const answer = result.questions[0];
        const labels = answer.answer_labels;
        if (result.questionCount !== 1 || answer.type !== state.hint.type ||
            matchText(answer.title) !== matchText(state.hint.title) ||
            !labels.length || new Set(labels).size !== labels.length || labels.length !== answer.answer_values.length ||
            (answer.type === '0' && labels.length !== 1) ||
            !labels.every((label, i) => state.hint.option.some(option => Object.hasOwn(option, label) &&
              matchText(option[label]) === matchText(answer.answer_values[i])))) {
          return stopClassroom(state, '课堂题库结果与当前题目不一致，请核对账务并手动作答。');
        }
        state.labels = labels;
        state.phase = 'ready';
        state.message = result.charged ? '课堂题库命中，本题扣 1 次。' : '已恢复课堂题库答案，本次未重复扣费。';
        showBilling(state.message, 'success');
      } catch (error) {
        if (job && !job.result) {
          const missed = !state.courseware && job.classroomMiss === true && error.classroomMiss === true;
          const failed = missed || ['INSUFFICIENT_BALANCE','INVALID_LICENSE','LICENSE_DISABLED','INVALID_REQUEST',
            'RATE_LIMITED','CLIENT_BUSY','PAYLOAD_TOO_LARGE','NO_VALID_QUESTIONS'].includes(error.message);
          if (previous?.state !== 'success') journal.put({ ...identity, requestId: job.requestId,
            title: missed ? '华医课堂题库未命中' : identity.title, state: failed ? 'failed' : 'uncertain', cost: failed ? 0 : null });
          const fresh = readyQuestion(state);
          if (!fresh) return;
          if (missed && !previous) {
            state.missedAt = state.since = Date.now();
            if (fresh.options.some(item => item.checked()) || !sameCourseware(state, fresh))
              return waitForManualAnswer(state, state.missedAt);
            state.trial = { order: fresh.options.map(item => item.label), attempt: 0 };
            state.phase = 'trial';
            state.message = '课堂题库未命中，本题未扣次。';
            showBilling(state.message);
            return;
          }
        }
        if (!classroomCurrent(state)) return;
        if (['INVALID_LICENSE', 'LICENSE_DISABLED'].includes(error.message)) {
          stopClassroom(state, 'Token 无效或已停用，请手动作答。');
          await forgetRejectedAuthorization(state.token);
        } else if (error.message === 'INSUFFICIENT_BALANCE') {
          remaining = 0;
          shared?.save(state.token, remaining, lastVerifyTime, 'balance');
          stopClassroom(state, '课堂答题余额不足，请手动作答。');
        } else if (state.courseware && error.message === 'INVALID_REQUEST') {
          stopClassroom(state, '课件答题服务未就绪或请求无效，请手动作答。');
        } else stopClassroom(state, '课堂查题结果未确认，请核对账务并手动作答。');
      } finally {
        examActionPending = false;
        if (alive) { renderBilling(); if (classroomCurrent(state)) tick(); }
      }
    }
    function submitClassroom(state, view) {
      if (view.options.some(option => option.checked()) || !sameCourseware(state, view))
        return stopClassroom(state, '课堂问答已有选择或已变化，请手动核对。');
      const labels = state.labels;
      state.phase = 'selecting';
      state.since = Date.now();
      state.message = state.trial ? '正在填写课堂答案。' : state.courseware ? '正在填写课件答案。' : '正在填写课堂题库答案。';
      const multiple = state.hint.type === '1';
      for (const option of view.options) {
        if (!classroomCurrent(state) || state.phase !== 'selecting' || !option.node.isConnected) return;
        const wanted = labels.includes(option.label);
        if ((multiple || wanted) && option.checked() !== wanted) option.node.click();
      }
    }
    function classroomStep(view) {
      const video = currentVideo(), id = currentId();
      if (!video || !verifiedKey || !videoAuthorization?.ready || !w.crypto?.subtle || !w.crypto.randomUUID ||
          !/^[\w-]{1,100}$/.test(id) || new URL(w.location.href).searchParams.getAll('cwid').length !== 1 ||
          !canUseBinding(verifiedKey) || dialog.open) return '';
      if (classroom?.key === view.key && !classroomCurrent(classroom)) {
        classroom.phase = 'manual';
        return '课堂授权、课件或播放器已变化，请手动核对，不再自动查询本题。';
      }
      if (!classroom || classroom.key !== view.key || classroom.cc !== view.cc) {
        const changedOnRetry = classroom?.phase === 'retry';
        classroom = { key: view.key, hint: view.hint, cc: view.cc, href: w.location.href, epoch, video,
          context: videoContext(video), token: verifiedKey,
          phase: 'stable', since: Date.now(), message: '正在核对课堂问题，课件答案或题库命中每题扣 1 次。' };
        if (changedOnRetry) stopClassroom(classroom, '课堂题目已变化，请手动作答。');
      }
      const state = classroom;
      const reopening = state.phase === 'retry';
      if (reopening && waitingForRetry()) {
        state.phase = 'trial';
        state.since = Date.now();
      }
      if (state.box !== view.box) {
        if (state.box && !reopening && ['query','ready','selecting','submitted','trial'].includes(state.phase))
          stopClassroom(state, '课堂答题窗口已变化，请手动核对，不再重复提交。');
        state.box = view.box;
        state.parent = view.box.parentElement;
        state.since = Date.now();
        const manual = event => {
          if (event.isTrusted && classroom === state && state.box === event.currentTarget &&
              state.phase !== 'finished' && (!state.missedAt || state.trial))
            stopClassroom(state, '课堂问答由你接管，请自行提交，关闭后自动续播。');
        };
        for (const type of ['pointerdown','keydown']) state.box.addEventListener(type, manual, { once: true });
        state.box.addEventListener('click', event => captureManualSubmit(state, event), true);
      }
      if (!classroomCurrent(state) || w.navigator.onLine === false) return '课堂问答已暂停，等待授权或网络恢复。';
      if (state.phase === 'stable' && Date.now() - state.since >= 600 && !checking && !receipts.busy && !examActionPending) {
        if (view.options.some(opt => opt.checked())) stopClassroom(state,'课堂问答已有选择，请手动提交。');
        else void askClassroom(state);
      }
      if (state.phase === 'trial' && Date.now() - state.since >= 1800) {
        state.labels = huayiClassroomTrial(state.trial, state.hint.type === '1');
        if (!state.labels.length || Date.now() - state.missedAt >= 86400000)
          return waitForManualAnswer(state, state.missedAt);
        state.phase = 'ready';
      }
      if (state.phase === 'ready') submitClassroom(state, view);
      if (state.phase === 'selecting' && classroomCurrent(state)) {
        const fresh = classroomAction()?.quiz;
        const same = fresh?.key === state.key && fresh.box === view.box && fresh.submit === view.submit &&
          sameCourseware(state, fresh) &&
          fresh.options.every(item => item.checked() === state.labels.includes(item.label));
        if (same && view.submit.isConnected && view.box.isConnected && view.options.every(item => item.node.isConnected)) {
          state.phase = 'submitted';
          state.since = Date.now();
          state.message = state.trial ? '课堂答案已提交，等待平台判定。' :
            state.courseware ? '课件答案已提交，等待平台判定。' : '课堂题库答案已提交，等待平台判定。';
          if (state.trial) state.freeLabels = state.labels;
          else if (!state.courseware) journal.put({ ...state.receipt, title: '华医课堂问答待确认' });
          view.submit.click();
        } else if (Date.now() - state.since >= 2500) stopClassroom(state, '无法确认课堂题选中状态，请手动作答。');
      }
      if (state.phase === 'submitted' && Date.now() - state.since >= 15000)
        stopClassroom(state, '平台暂未确认本次作答，请手动核对。');
      return state.message;
    }
    function waitingForRetry() {
      const state = classroom;
      if (state?.phase !== 'retry') return false;
      if (classroomCurrent(state) && w.navigator.onLine !== false && Date.now() - state.since <= 5000) return true;
      waitForManualAnswer(state, state.missedAt);
      return false;
    }
    function classroomFeedback(result, retry) {
      const state = classroom;
      if (!state || !classroomCurrent(state) || state.phase !== 'submitted' ||
          state.cc !== result.matches('.ccRightTips, .ccWrongTips')) return;
      if (Date.now() - state.since > 15000 || (!state.box.contains(result) && !result.contains(state.box) &&
          (!state.parent?.contains(result) || state.box.checkVisibility({ visibilityProperty: true, opacityProperty: true })))) return;
      const verdict = huayiClassroomVerdict(result);
      if (!verdict) return;
      state.phase = 'finished';
      if (verdict === 'wrong') {
        if (state.trial && retry && retry.isConnected && result.contains(retry) && w.navigator.onLine !== false) {
          state.phase = 'retry';
          state.since = Date.now();
          state.freeLabels = null;
          try { retry.click(); } catch { waitForManualAnswer(state, state.missedAt); }
          return true;
        }
        stopClassroom(state, '本题未通过，请手动核对，不再自动重答。');
        return;
      }
      if (!state.courseware && !state.freeLabels) {
        journal.put(state.receipt);
        return;
      }
      if (state.reviewSent || !canUseBinding(state.token)) return;
      state.reviewSent = true;
      examActionPending = true;
      renderBilling();
      void client.confirmClassroom(state.job, state.freeLabels).catch(async error => {
        if (!alive || verifiedKey !== state.token) return;
        showBilling('课堂作答已通过，收录未确认，未重复扣次。', 'warning');
        if (['INVALID_LICENSE','LICENSE_DISABLED'].includes(error.message)) await forgetRejectedAuthorization(state.token);
      }).finally(() => { examActionPending = false; if (alive) renderBilling(); });
    }
    async function queryExam(parsed, context, automatic = false, confirmedOffer = null) {
      if (examActionPending || checking || receipts.busy || !alive || pageKind(w.location.href) !== 'exam') return;
      if (automatic && examPaused) return;
      const licenseKey = verifiedKey;
      if (!licenseKey) { openGuide(); return; }
      if (!canUseBinding(licenseKey)) return;
      if (!parsed.hints.length || !context) {
        showBilling('需要完整题目和课件标识，请从课程入口进入考试。', 'warning');
        return;
      }
      autoUsed = true;
      autoAuthorization = null;
      repurchaseOffer = null;
      examActionPending = true;
      renderBilling();
      const fingerprint = JSON.stringify(context), href = w.location.href, requestEpoch = epoch;
      const active = () => alive && epoch === requestEpoch && w.location.href === href;
      const sameExam = current => active() && JSON.stringify(examBatch(current)) === fingerprint;
      function deferAutomaticQuery() {
        if (!automatic || !examPaused) return false;
        armExam();
        return true;
      }
      let identity, job, replayReceipt;
      try {
        const owner = await digest(licenseKey);
        identity = { owner, scope: await digest(JSON.stringify([owner, w.location.origin, fingerprint])), title: '华医考试' };
        if (!active() || !canUseBinding(licenseKey) || deferAutomaticQuery()) return;
        const previous = journal.find(identity.scope);
        if (confirmedOffer?.scope && (confirmedOffer.scope !== identity.scope || confirmedOffer.requestId !== previous?.requestId ||
            previous.state === 'failed')) {
          showBilling('题目或原请求已变化，本次未发起新的收费请求。', 'warning');
          return;
        }
        if (!automatic && !confirmedOffer && !previous && paid?.scope !== identity.scope) {
          showBilling('没有可重试的请求。', 'warning');
          return;
        }
        let result, reused = !confirmedOffer && paid?.scope === identity.scope;
        if (reused) result = paid.result;
        else {
          if (automatic && previous?.state === 'failed') {
            showBilling('此前查题未成功。请核对后手动重试。', 'warning');
            return;
          }
          if (previous && previous.state !== 'failed') {
            showBilling('正在核对原请求账务…');
            const receipt = await client.receipts(licenseKey, previous.requestId);
            if (!active() || !canUseBinding(licenseKey)) return;
            remaining = receipt.remaining;
            shared?.save(licenseKey, remaining, lastVerifyTime, 'balance');
            const row = receipt.items.find(item => item.requestId === previous.requestId && !item.archived);
            if (row?.status === 'failed' && row.charged === 0) {
              journal.put({ ...identity, requestId: previous.requestId, state: 'failed', cost: 0 });
              showBilling(`原请求失败，余额 ${remaining} 次。再次点击可发起新查询。`, 'warning');
              return;
            }
            if (row?.status !== 'success') {
              showBilling('原请求结果待确认，请稍后核对账务。', 'warning');
              return;
            }
            const age = Date.parse(receipt.serverTime) - Date.parse(row.completedAt);
            if (!Number.isFinite(age) || age < 0) {
              showBilling('原请求已扣费，但暂时无法确认答案恢复时限。本次未发起新查询。', 'warning');
              return;
            }
            if (age > 30000) {
              if (!confirmedOffer) {
                repurchaseOffer = { scope: identity.scope, requestId: row.requestId };
                showBilling(`原请求已扣 ${row.charged} 次，余额 ${remaining} 次。已超出 30 秒答案恢复时限。`, 'success');
                return;
              }
            } else if (!confirmedOffer) replayReceipt = row;
          }
          if (!sameExam(parseQuestions())) { showBilling('题目已变化，请重新确认后查询。', 'warning'); return; }
          if (deferAutomaticQuery()) return;
          job = client.makeJob(context, licenseKey);
          if (replayReceipt) {
            job.requestId = replayReceipt.requestId;
            showBilling('正在用原请求取回答案…');
          } else {
            if (!automatic && !confirmedOffer && previous?.state === 'failed') job.requestId = previous.requestId;
            showBilling('正在查询题库…');
          }
          if (!journal.begin({ ...identity, requestId: job.requestId }, previous)) {
            showBilling(trackingWarning, 'warning');
            return;
          }
          result = await client.query(job, !!replayReceipt);
          journal.put({ ...identity, requestId: job.requestId, state: 'success', count: result.questionCount,
            cost: result.charged || result.originalCharged });
          paid = { scope: identity.scope, result };
          if (!active() || verifiedKey !== licenseKey || !canUseBinding(licenseKey)) return;
          if (shouldUpdateBalance(result, reused)) {
            remaining = result.remaining;
            shared?.save(licenseKey, remaining, lastVerifyTime, 'balance');
          }
        }
        const applyAnswers = () => {
          if (!active() || !canUseBinding(licenseKey)) return;
          const current = parseQuestions();
          const layout = JSON.stringify(current.hints);
          const layoutUnchanged = () => {
            if (!active() || examPaused) return false;
            const latest = parseQuestions();
            return JSON.stringify(latest.hints) === layout && latest.controls?.every((inputs, row) =>
              inputs.every((input, column) => input === current.controls[row]?.[column]));
          };
          const count = sameExam(current) ? fillExam(result, current, layoutUnchanged) : 0;
          const needsReview = count < result.questionCount || count < parsed.hints.length;
          showBilling(`返回 ${result.questionCount} 题，填入 ${count} 题，本次扣 ${reused ? 0 : result.charged} 次。` +
            (reused ? '' : ` 余额 ${remaining} 次。`) +
            (needsReview ? ' 请手动核对其余题目。' : ' 答案已填入。'), needsReview ? 'warning' : 'success');
        };
        if (examPaused) {
          resumeExamFill = applyAnswers;
          showBilling('已收到题库结果；恢复考试自动化后继续填入。');
        } else applyAnswers();
      } catch (error) {
        const messages = {
          QUESTION_BANK_MISS: '题库未覆盖本次所需题目，本次未扣费。',
          INVALID_LICENSE: 'Token 无效，本次未扣费。',
          LICENSE_DISABLED: 'Token 已停用，本次未扣费。',
          INSUFFICIENT_BALANCE: '余额不足，本次未扣费。',
          INVALID_REQUEST: '查题参数不完整，本次未扣费。',
          NO_VALID_QUESTIONS: '未取得可用答案，本次未扣费。',
          PAYLOAD_TOO_LARGE: '题目超出接口大小限制，本次未扣费。',
          CLIENT_BUSY: '已有请求在处理，本次未发起收费查询。',
          RATE_LIMITED: '请求较频繁，本次未扣费。',
          IDEMPOTENCY_KEY_EXPIRED: '已超出 30 秒答案恢复时限，本次未新增扣费。'
        };
        if (job && !job.result && !replayReceipt) {
          const failed = !job.attempted || Object.hasOwn(messages, error.message);
          journal.put({ ...identity, requestId: job.requestId, state: failed ? 'failed' : 'uncertain', cost: failed ? 0 : null });
        }
        if (active() && ['INVALID_LICENSE', 'LICENSE_DISABLED'].includes(error.message)) {
          await forgetRejectedAuthorization(licenseKey);
        } else if (active() && error.message === 'INSUFFICIENT_BALANCE' && canUseBinding(licenseKey)) {
          remaining = 0;
          shared?.save(licenseKey, remaining, lastVerifyTime, 'balance');
        }
        if (active()) showBilling(Object.hasOwn(messages, error.message) ? messages[error.message] :
          '请求或账务未能确认，请再次点击核对原请求。', 'warning');
      } finally {
        examActionPending = false;
        renderBilling();
      }
    }
    button.onclick = event => {
      if (!event.isTrusted) return;
      const parsed = parseQuestions();
      void queryExam(parsed, examBatch(parsed));
    };
    repurchase.onclick = event => {
      if (!event.isTrusted) return;
      if (!verifiedKey) { openGuide(); return; }
      const offer = repurchaseOffer || {};
      if (!w.confirm('新建收费请求可能重复扣费，是否继续？')) return;
      const parsed = parseQuestions();
      void queryExam(parsed, examBatch(parsed), false, offer);
    };
    checkAutoExam = parsed => {
      if (examPaused || !autoAuthorization || autoUsed || examActionPending || checking || dialog.open ||
          autoAuthorization.href !== w.location.href || autoAuthorization.epoch !== epoch) return;
      const context = parsed.hints.length ? examBatch(parsed) : null;
      const fingerprint = context ? JSON.stringify(context) : '';
      if (fingerprint !== stableBatch) {
        stableBatch = fingerprint;
        stableSince = Date.now();
        return;
      }
      if (context && Date.now() - stableSince >= 600) void queryExam(parsed, context, true);
    };
    renderReceipts();
    renderBilling();
    if (!isExam && pageKind(w.location.href) === 'video') {
      videoAuthorization = { ready: false, open: openGuide, classroomStep, classroomFeedback, waitingForRetry,
        clearClassroom: () => { classroom = null; }, allowed: () => {
        if (verifiedKey) canUseBinding(verifiedKey);
        return !!verifiedKey;
      } };
      void initializeGuide().then(() => {
        if (!alive) return;
        readingTabAuthorization = false;
        renderBilling();
        videoAuthorization.ready = true;
        finishVideoAuthorization();
      });
    } else void initializeGuide();
  }
  function waiting(message, since, duration) {
    const remaining = Math.max(0, Math.ceil((duration - (Date.now() - since)) / 1000));
    say(`${message}（剩余 ${remaining} 秒）`);
  }
  function clearWatchers() {
    videoAuthorization?.clearClassroom();
    if (examNavigationTimer !== null) w.clearTimeout(examNavigationTimer);
    examNavigationTimer = null;
    if (videoPauseTimer !== null) w.clearTimeout(videoPauseTimer);
    videoPauseTimer = null; reminderRecovery = null; mediaPauseIntent = null; mediaPlayIntent = null; buffering = null;
    if (timer !== null) w.clearInterval(timer);
    if (scheduled !== null) w.clearTimeout(scheduled);
    timer = scheduled = null;
    observer?.disconnect(); observer = null;
    for (const [video, handlers] of bound) {
      for (const [name, handler] of handlers) video.removeEventListener(name, handler);
      playAttempts.delete(video);
    }
    bound.clear();
  }
  function backgroundPlaybackActive() {
    return alive && enabled && !pausedByUser && !pageAway && !restoreWatchers && !navigating &&
      d.visibilityState === 'hidden' && pageKind(w.location.href) === 'video' &&
      activeVideo?.isConnected && !activeVideo.paused && !activeVideo.ended;
  }
  function stopLocalRtc() {
    const rtc = localRtc;
    localRtc = null;
    if (!rtc) return;
    w.clearTimeout(rtc.timeout);
    for (const resource of [...rtc.channels, ...rtc.peers]) {
      try { resource.close(); } catch { /* Already closed. */ }
    }
  }
  function stopBackgroundKeepalive() {
    const title = backgroundTitle;
    backgroundTitle = null;
    if (title) {
      w.clearInterval(title.timer);
      if (d.title === title.owned) d.title = title.base;
    }
    stopLocalRtc();
    rtcRetryAt = rtcFailures = 0;
  }
  function startLocalRtc() {
    if (localRtc || Date.now() < rtcRetryAt || typeof w.RTCPeerConnection !== 'function') return;
    const rtc = { peers: [], channels: [], pending: [[], []], chains: [Promise.resolve(), Promise.resolve()],
      started: Date.now(), disconnectedAt: null, opened: false, timeout: null };
    localRtc = rtc;
    const valid = () => localRtc === rtc && backgroundPlaybackActive();
    const fail = () => {
      if (localRtc !== rtc) return;
      stopLocalRtc();
      rtcFailures++;
      rtcRetryAt = Date.now() + Math.min(30000, 2000 * 2 ** Math.min(4, rtcFailures - 1));
    };
    rtc.fail = fail;
    function addCandidate(target, candidate) {
      if (!candidate || !valid()) return;
      const peer = rtc.peers[target];
      if (!peer.remoteDescription) {
        if (rtc.pending[target].length < 32) rtc.pending[target].push(candidate);
        return;
      }
      rtc.chains[target] = rtc.chains[target].then(() => {
        if (valid()) return peer.addIceCandidate(candidate);
      }).catch(fail);
    }
    function checkOpen() {
      if (!valid() || rtc.opened || rtc.channels.length !== 2 || rtc.channels.some(channel => channel.readyState !== 'open')) return;
      if (Date.now() - rtc.started > 12000) { fail(); return; }
      rtc.opened = true;
      w.clearTimeout(rtc.timeout);
      rtcRetryAt = rtcFailures = 0;
    }
    function bindChannel(channel) {
      rtc.channels.push(channel);
      channel.onopen = checkOpen;
      channel.onerror = channel.onclose = fail;
      checkOpen();
    }
    try {
      // Same-tab peers only. No media, external ICE servers or application payloads.
      const a = new w.RTCPeerConnection({ iceServers: [] });
      rtc.peers.push(a);
      const b = new w.RTCPeerConnection({ iceServers: [] });
      rtc.peers.push(b);
      a.onicecandidate = event => addCandidate(1, event.candidate);
      b.onicecandidate = event => addCandidate(0, event.candidate);
      b.ondatachannel = event => {
        if (valid()) bindChannel(event.channel);
        else event.channel.close();
      };
      bindChannel(a.createDataChannel('huayi-local-playback'));
      for (const peer of rtc.peers) peer.onconnectionstatechange = () => {
        if (!valid()) return;
        if (['failed', 'closed'].includes(peer.connectionState)) { fail(); return; }
        rtc.disconnectedAt = rtc.peers.some(item => item.connectionState === 'disconnected') ?
          (rtc.disconnectedAt ?? Date.now()) : null;
      };
      rtc.timeout = w.setTimeout(fail, 12000);
      void (async () => {
        const offer = await a.createOffer();
        if (!valid()) return;
        await a.setLocalDescription(offer);
        if (!valid()) return;
        await b.setRemoteDescription(a.localDescription);
        if (!valid()) return;
        for (const candidate of rtc.pending[1].splice(0)) addCandidate(1, candidate);
        const answer = await b.createAnswer();
        if (!valid()) return;
        await b.setLocalDescription(answer);
        if (!valid()) return;
        await a.setRemoteDescription(b.localDescription);
        if (!valid()) return;
        for (const candidate of rtc.pending[0].splice(0)) addCandidate(0, candidate);
      })().catch(fail);
    } catch { fail(); }
  }
  function syncBackgroundKeepalive() {
    if (!backgroundPlaybackActive()) { stopBackgroundKeepalive(); return; }
    if (!backgroundTitle) {
      const title = { base: d.title, owned: null, alternate: false, timer: null };
      backgroundTitle = title;
      title.timer = w.setInterval(() => {
        if (backgroundTitle !== title) return;
        if (!backgroundPlaybackActive()) { stopBackgroundKeepalive(); return; }
        if (d.title !== (title.owned ?? title.base)) title.base = d.title;
        title.owned = (title.alternate ? '后台播放' : '学习中') + (title.base ? ' · ' + title.base : '');
        title.alternate = !title.alternate;
        d.title = title.owned;
      }, 1300);
    }
    if (localRtc?.disconnectedAt != null && Date.now() - localRtc.disconnectedAt >= 10000) localRtc.fail();
    startLocalRtc();
  }
  function stop(message, pause = true) {
    pendingVideoStart = null;
    pendingExam = null;
    enabled = false; restoreWatchers = false; recoveryVideo = null; epoch++; save(); clearWatchers();
    stopBackgroundKeepalive();
    if (pause) for (const video of d.querySelectorAll('video')) { try { video.pause(); } catch {} }
    say(message);
  }
  function pauseByUser(message, pause = true) {
    pausedByUser = true;
    stop(message, pause);
  }
  function currentVideo() {
    const videos = [...d.querySelectorAll('video')];
    return videos.find(video => !video.hidden && (video.offsetWidth || video.offsetHeight)) || videos[0] || null;
  }
  function clearUserActivity() {
    if (userActivityTimer !== null) w.clearTimeout(userActivityTimer);
    userActivityTimer = null;
    for (const timerId of userActivityBurstTimers) w.clearTimeout(timerId);
    userActivityBurstTimers.clear();
  }
  function scheduleUserActivity(delay = 5 * 60 * 1000 + Math.random() * 5 * 60 * 1000) {
    if (userActivityTimer !== null || !alive || pageKind(w.location.href) !== 'video') return;
    const href = w.location.href;
    userActivityTimer = w.setTimeout(() => {
      userActivityTimer = null;
      if (!alive || pageAway || frozen || href !== w.location.href || pageKind(w.location.href) !== 'video') return;
      const rect = currentVideo()?.getBoundingClientRect();
      const area = rect?.width > 0 && rect?.height > 0 ? rect : {
        left: w.innerWidth * 0.2, top: w.innerHeight * 0.2,
        width: w.innerWidth * 0.6, height: w.innerHeight * 0.6
      };
      for (let i = 0; i < 3; i++) {
        const timerId = w.setTimeout(() => {
          userActivityBurstTimers.delete(timerId);
          if (!alive || pageAway || frozen || href !== w.location.href || pageKind(w.location.href) !== 'video') return;
          d.dispatchEvent(new w.MouseEvent('mousemove', {
            view: w, bubbles: true, cancelable: true,
            clientX: area.left + Math.random() * area.width,
            clientY: area.top + Math.random() * area.height
          }));
        }, i * 200);
        userActivityBurstTimers.add(timerId);
      }
      scheduleUserActivity();
    }, delay);
  }
  function videoFinished(video) {
    if (!video) return false;
    const context = videoContext(video);
    if (video.ended) completedVideos.set(video, context);
    return completedVideos.get(video) === context;
  }
  function requireVideoAuthorization() {
    if (!billingOrigin || pageKind(w.location.href) !== 'video' ||
        (videoAuthorization?.allowed() && !tokenGuide?.open)) return true;
    const video = currentVideo();
    if (enabled) stop('请先完成 Token 验证。');
    else for (const item of d.querySelectorAll('video')) { try { item.pause(); } catch {} }
    pendingVideoStart = { video, context: videoContext(video), href: w.location.href, navigationEpoch };
    say(videoAuthorization?.ready ? '请先绑定 Token，验证后继续播放。' : '正在读取 Token 授权，请稍候。');
    if (videoAuthorization?.ready) videoAuthorization.open();
    return false;
  }
  function finishVideoAuthorization() {
    const pending = pendingVideoStart;
    if (!pending || !alive || loginExpired || pausedByUser || pageAway || frozen || restoreWatchers || navigating) return;
    if (pending.navigationEpoch !== navigationEpoch || pending.href !== w.location.href || pending.video !== currentVideo() ||
        (pending.video && (!pending.video.isConnected || videoContext(pending.video) !== pending.context))) {
      pendingVideoStart = null;
      return;
    }
    if (videoAuthorization?.allowed() && !tokenGuide?.open) {
      pendingVideoStart = null;
      start();
    } else if (videoAuthorization?.ready) videoAuthorization.open();
  }
  function rememberMediaPlayIntent(event) {
    if (!event.isTrusted || !event.target?.closest) return;
    const video = currentVideo();
    const player = video?.closest('#player') || video?.parentElement;
    const control = event.target.closest('button, [role="button"], [title], [aria-label], .pv-icon-btn-play, .ccH5TogglePlay');
    const label = control?.getAttribute('aria-label') || control?.getAttribute('title') || text(control);
    if (!video?.paused || panel?.contains(event.target) || tokenGuide?.contains(event.target) ||
        (event.target !== video && (player === d.body || !player?.contains(event.target))) ||
        (event.target !== video && !/播放|继续|\bplay\b|\bresume\b/i.test(label) && !control?.matches('.pv-icon-btn-play, .ccH5TogglePlay')) ||
        event.target.closest('input, textarea, select, [contenteditable]') ||
        (event.type === 'keydown' && ![' ', 'k', 'K', 'MediaPlayPause', 'Enter'].includes(event.key))) return;
    mediaPlayIntent = { video, context: videoContext(video), at: Date.now() };
  }
  function onVideoPlay(event) {
    const video = event.target;
    if (!alive || navigating || pageAway || frozen || restoreWatchers || video?.tagName !== 'VIDEO' ||
        video !== currentVideo() || video.paused || video.ended) return;
    if (loginExpired || handleLoginNotice() || tokenGuide?.open) { video.pause(); return; }
    const manual = mediaPlayIntent?.video === video && mediaPlayIntent.context === videoContext(video) &&
      Date.now() - mediaPlayIntent.at < 1000;
    mediaPlayIntent = null;
    if (videoFinished(video) && !manual) { video.pause(); if (enabled) tick(); return; }
    if (manual) completedVideos.delete(video);
    if (enabled) {
      if (video !== activeVideo) bindVideo(video);
      if (manual) tick();
      return;
    }
    if ((pausedByUser || hasRun) && !manual) { video.pause(); return; }
    start();
  }
  function onMediaPause(event) {
    if (event.target?.tagName === 'VIDEO') onVideoPause(event.target);
  }
  function onMediaEnded(event) {
    const video = event.target;
    if (video?.tagName !== 'VIDEO' || video !== currentVideo() || !video.ended) return;
    videoFinished(video);
    if (enabled) {
      if (waitSince === null) waitSince = Date.now();
      tick();
    }
  }
  function onMediaLoadStart(event) {
    const video = event.target;
    if (video?.tagName !== 'VIDEO' || video !== currentVideo()) return;
    if (pendingVideoStart?.video === video) pendingVideoStart = null;
    videoContext(video, true);
    noteBuffering(video);
  }
  function invalidateVideoStart() {
    navigationEpoch++;
    pendingVideoStart = null;
    mediaPlayIntent = null;
  }
  function navigate(url, message = '正在进入下一课件…') {
    const u = courseURL(url);
    if (!alive || !enabled || navigating || !u || u.searchParams.get('cwid') === currentId()) return false;
    navigating = true; save(); clearWatchers();
    stopBackgroundKeepalive();
    say(message);
    try { w.location.assign(u.href); }
    catch { navigating = false; stop('页面未允许跳转，请手动打开下一课件。', false); return false; }
    return true;
  }
  function nextCourse() {
    const id = currentId();
    const pending = items.find(item => item.id !== passedCourse && item.status === '待考试');
    if (pending) {
      if (pending.id !== id) return navigate(pending.url, '正在打开待考试课件…');
      stop('当前课件待考试，请点击平台上的考试入口。', false);
      return false;
    }
    const candidate = items.find(item => item.id !== id && item.id !== passedCourse &&
      ['学习中', '未学习'].includes(item.status));
    if (candidate) return navigate(candidate.url);
    stop('未找到可继续学习的课件，请核对课程列表。');
    return false;
  }
  function enterAvailableExam(confirmedPending = false) {
    let pending = false;
    const controls = d.querySelectorAll('button, a, input[type="button"], input[type="submit"], [role="button"], #exam, [onclick]');
    for (const entry of controls) {
      const anchor = entry.tagName === 'A';
      const label = (entry.tagName === 'INPUT' ? entry.value : text(entry)).replace(/\s/g, '');
      if (label !== '进入考试' && !(anchor && entry.id === 'exam')) continue;
      if (entry.querySelector('button, a, input, [role="button"]')) continue;
      if (!entry.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;

      const href = anchor ? entry.getAttribute('href')?.trim() || '' : '';
      const placeholder = anchor && (!href || href.startsWith('#') || /^javascript:\s*void\(0\);?$/i.test(href));
      const nativeEventEntry = anchor && entry.id === 'jrks' && href === '#' &&
        (confirmedPending || entry.classList.contains('inputstyle2'));
      if (anchor && !placeholder && (entry.origin !== w.location.origin || entry.username || entry.password ||
          pageKind(entry.href) !== 'exam')) continue;

      if ((placeholder && !nativeEventEntry) || entry.closest(':disabled, [disabled], [aria-disabled="true"], [inert], [data-locked="true"], .notClick, .disabled, .is-disabled, .locked') ||
          w.getComputedStyle(entry).pointerEvents === 'none') {
        pending = true;
        continue;
      }

      navigating = true; save(); clearWatchers();
      stopBackgroundKeepalive();
      say('平台已开放考试，正在进入…');
      const clickEpoch = epoch, pageHref = w.location.href, navigation = navigationEpoch;
      examNavigationTimer = w.setTimeout(() => {
        examNavigationTimer = null;
        if (!alive || !enabled || !navigating || clickEpoch !== epoch) return;
        const samePage = nativeEventEntry && w.location.href.split('#')[0] === pageHref.split('#')[0];
        if (!samePage && (pageHref !== w.location.href || navigation !== navigationEpoch)) return;
        navigating = false;
        stop(entry.getAttribute('target') === '_blank' ? '考试入口已点击，请查看新标签页。' : '考试入口已点击但页面未跳转，请手动确认。', false);
      }, 3000);
      try { entry.click(); }
      catch { navigating = false; stop('未能打开考试入口，请手动确认。', false); }
      return 'entered';
    }
    return pending ? 'pending' : '';
  }
  function waitPendingExam(id, confirmed) {
    if (!pendingExam || pendingExam.id !== id || pendingExam.href !== w.location.href) {
      pendingExam = { id, href: w.location.href, at: Date.now(), video: null, context: null, seeked: false };
    }
    const phase = pendingExam;
    if (Date.now() - phase.at >= 45000) {
      stop('课件已标记待考试，但平台尚未开放考试入口，请核对平台状态。');
      return;
    }
    const video = currentVideo(), context = videoContext(video);
    if (phase.video !== video || phase.context !== context) {
      phase.video = video; phase.context = context; phase.seeked = false;
    }
    if (video) bindVideo(video, false);
    if (video && confirmed && !videoFinished(video)) {
      if (!phase.seeked && w.navigator.onLine !== false && video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 1) {
        const target = video.duration - 1, ranges = video.seekable;
        const available = Array.from({ length: ranges.length }, (_, i) => ranges.start(i) <= target && ranges.end(i) >= target).some(Boolean);
        if (available) {
          // Only a current platform-confirmed pending exam may restore an already completed, seekable video.
          phase.seeked = true;
          try { video.currentTime = target; }
          catch { stop('播放器未接受已完成课件的位置恢复，请手动确认。', false); return; }
          if (!alive || !enabled || pausedByUser || pendingExam !== phase || context !== videoContext(video)) return;
          playTried.delete(video);
        }
      }
      if (phase.seeked) {
        if (handleBuffering(video)) return;
        bindVideo(video);
        waiting('正在播放已完成课件尾段，等待平台开放考试入口…', phase.at, 45000);
        return;
      }
    }
    waiting(!confirmed ? '等待平台读取当前课件状态…' : !video || !videoFinished(video) ?
      '课件已标记待考，正在读取播放器可回看范围…' : '当前课件待考试，等待平台开放考试入口…', phase.at, 45000);
  }
  function originalCourseList() {
    try {
      const url = new URL(home);
      if (url.origin === w.location.origin && !url.username && !url.password && pageKind(url.href) === 'list' &&
          url.searchParams.getAll('cid').length <= 1 && (url.searchParams.get('cid') || '') === scope) return url;
    } catch { /* No saved course list. */ }
    return null;
  }
  function courseIds(url) {
    const params = new URL(url).searchParams;
    return ['cwid', 'cwrid'].flatMap(name => params.getAll(name)).filter(value => /^[\w-]{1,100}$/.test(value));
  }
  function verifiedResultRows(rows, progress) {
    // Some result lists omit links on completed rows. Only use links from a complete, consistent project list.
    if (!progress || !rows.length || Number(progress[1]) >= Number(progress[2])) return null;
    const project = [...d.querySelectorAll('li.state_cour_lis')].filter(row =>
      row.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
    if (project.length !== Number(progress[2]) ||
        project.filter(row => rowStatus(row) === '已完成').length !== Number(progress[1])) return null;
    const links = new Set();
    for (const row of project) {
      if (!['学习中', '未学习', '待考试'].includes(rowStatus(row)) ||
          row.matches('[inert], [aria-disabled="true"], .disabled, .locked') ||
          row.querySelector('.state_lis_btn:is(:disabled, [aria-disabled="true"], .disabled, .locked)')) continue;
      const url = rowURL(row);
      if (url) links.add(url.href);
    }
    return rows.filter(item => links.has(item.url));
  }
  function continueAfterResult() {
    const results = [...new Set([...d.querySelectorAll('.tips_text')]
      .filter(node => node.getClientRects().length && w.getComputedStyle(node).visibility === 'visible')
      .map(text).filter(Boolean))];
    const result = results.length === 1 ? results[0] : '';
    say(result || '等待考试结果…');
    if (!result) return;
    if (!billingOrigin) { if (enabled) stop(result, false); return; }
    const outcome = result.replace(/\s/g, '').replace(/[！!。]$/, '');
    const lesson = outcome === '本课件已学习完毕';
    if (!lesson && !['考试通过', '完成项目学习可以申请学分了'].includes(outcome)) {
      if (/未通过|不通过|不合格/.test(result)) stop(result, false);
      return;
    }
    const label = lesson ? '本课件已学习完毕' : '考试通过';
    if (pausedByUser) {
      say(label + '，续课已暂停。');
      return;
    }
    const progress = lesson && d.body.innerText.match(/学习进度\s*[：:]?\s*(\d+)\s*[\/／]\s*(\d+)/);
    if (progress && Number(progress[2]) > 0 && Number(progress[1]) === Number(progress[2])) {
      stop('项目课件已全部完成。', false);
      return;
    }
    const list = originalCourseList();
    if (!list && (!lesson || home)) {
      stop(label + '，未找到原课程列表，请手动返回。', false);
      return;
    }
    const referrer = d.referrer ? new URL(d.referrer) : null;
    const examIds = !lesson && referrer?.origin === w.location.origin && pageKind(referrer.href) === 'exam' &&
      (!referrer.searchParams.has('cid') || referrer.searchParams.get('cid') === scope) ? courseIds(referrer.href) : [];
    const ids = new Set([...courseIds(w.location.href), ...examIds]);
    if (lesson) {
      if (ids.size !== 1 || (cid && validSaved && saved.scope && saved.scope !== cid)) {
        stop(label + '，课件编号不明确，请返回课程列表核对。', false);
        return;
      }
      // A user may have started in the player, without visiting a project list.
      const rows = readCourses().filter(item => {
        const params = new URL(item.url).searchParams;
        return params.getAll('cwid').length === 1 && (!scope || !params.has('cid') || params.get('cid') === scope);
      });
      const verified = !list && verifiedResultRows(rows, progress);
      if (verified) {
        if (!verified.some(item => !ids.has(item.id))) {
          if (Date.now() - startAt < 5000) say('正在核对课件列表，等待可用的课件入口…');
          else stop('没有可用的后续课件入口，请核对课程列表。', false);
          return;
        }
        items = verified;
        passedCourse = [...ids][0];
        enabled = true;
        nextCourse();
        return;
      }
      if (rows.some(item => ids.has(item.id)) && rows.some(item => !ids.has(item.id))) items = rows;
      const waitingForList = !items.some(item => ids.has(item.id)) ||
        (!list && !items.some(item => !ids.has(item.id) && ['未学习', '学习中', '待考试'].includes(item.status)));
      if (waitingForList && Date.now() - startAt < 5000) {
        say('本课件已学习完毕，正在核对课件列表…');
        return;
      }
    }
    const completed = items.filter(item => ids.has(item.id));
    if (completed.length !== 1) {
      stop(label + '，未能对应原课件，请返回课程列表核对。', false);
      return;
    }
    passedCourse = completed[0].id;
    enabled = true;
    if (!list) { nextCourse(); return; }
    navigating = true;
    save();
    clearWatchers();
    say(label + '，正在返回课程列表并选择下一课件…');
    try { w.location.assign(list.href); }
    catch { navigating = false; stop(label + '，请手动返回课程列表。', false); }
  }
  function handleLoginNotice() {
    if (!alive || pageKind(w.location.href) !== 'video') return false;
    if (!loginExpired) {
      let pluginNotice = false;
      for (const box of d.querySelectorAll('.layui-layer, .el-message-box, .el-dialog, [role="dialog"], [role="alertdialog"]')) {
        if (panel?.contains(box) || tokenGuide?.contains(box) ||
            !box.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
        const content = box.querySelector('.layui-layer-content, .el-message-box__message, .el-dialog__body') || box;
        const message = text(content).replace(/\s/g, '');
        if (message.includes('系统检测到此浏览器安装了异常插件')) { pluginNotice = true; continue; }
        if (!/^(?:信息|提示)?(?:(?:登录|登陆)(?:已)?(?:过期|失效)[，,。]?)?请重新(?:登录|登陆)[。！!]?(?:确定|确认)?$/.test(message)) continue;
        loginExpired = true;
        stop(loginExpiredMessage);
        if (tokenGuide?.open) tokenGuide.close();
        statusEl.disabled = true;
        break;
      }
      if (!loginExpired && pluginNotice && !platformBlockMessage) {
        platformBlockMessage = '平台检测到异常插件，自动流程已暂停。请按平台提示处理后刷新。';
        stop(platformBlockMessage);
        if (tokenGuide?.open) tokenGuide.close();
        statusEl.disabled = true;
      }
    }
    if (loginExpired) say(loginExpiredMessage);
    else if (platformBlockMessage) say(platformBlockMessage, '#c0392b');
    return loginExpired || !!platformBlockMessage;
  }
  function holdExpiredPlayback(event) {
    if (loginExpired && event.target?.tagName === 'VIDEO' && event.target.isConnected) {
      try { event.target.pause(); } catch { /* Keep the login notice visible. */ }
    }
  }
  function applyUpstreamPopupSourceBlocks() {
    if (!alive || pageKind(w.location.href) !== 'video') return;
    if (!popupInteractionBlocked) {
      try {
        if (typeof isInteraction !== 'undefined') {
          const previous = isInteraction;
          isInteraction = 'off';
          if (isInteraction === 'off') {
            popupInteractionValue = previous;
            popupInteractionBlocked = true;
          }
        }
      } catch {}
    }
    if (popupQuestionPlayer && popupQuestionPlayer !== w.player) releaseCoursewarePlayer();
    if (coursewareBatch && coursewareBatch.href !== w.location.href) coursewareBatch = null;
    if (popupQuestionPlayer) return;
    const player = w.player;
    if (!player || typeof player.sendQuestion !== 'function') return;
    try {
      const descriptor = Object.getOwnPropertyDescriptor(player, 'sendQuestion');
      const send = player.sendQuestion;
      const replacement = function(rows) {
        if (!arguments.length) return;
        try {
          if (player === w.player && player === popupQuestionPlayer && currentId() &&
              /\/course_ware_polyv\.aspx$/i.test(w.location.pathname)) {
            const context = videoContext(currentVideo()), href = w.location.href, old = coursewareBatch;
            const copy = copyHuayiQuestions(rows);
            if (copy.length && old?.player === player && old.href === href && (!old.context || old.context === context)) {
              const incoming = new Set(rows.map(row => row?.examid));
              for (const row of old.rows) {
                if (copy.length >= 200) break;
                if (!incoming.has(row.examid)) copy.push(row);
              }
            }
            coursewareBatch = copy.length ? { player, href, context, rows: copy } : null;
          }
        } catch { /* The original player must still receive its questions. */ }
        return Reflect.apply(send, this, arguments);
      };
      player.sendQuestion = replacement;
      if (player.sendQuestion === replacement) {
        popupQuestionPlayer = player;
        popupQuestionReplacement = replacement;
        popupQuestionDescriptor = descriptor;
      }
    } catch {}
  }
  function releaseCoursewarePlayer() {
    if (popupQuestionPlayer?.sendQuestion === popupQuestionReplacement) {
      try {
        if (popupQuestionDescriptor) Object.defineProperty(popupQuestionPlayer, 'sendQuestion', popupQuestionDescriptor);
        else delete popupQuestionPlayer.sendQuestion;
      } catch {}
    }
    popupQuestionPlayer = popupQuestionReplacement = popupQuestionDescriptor = coursewareBatch = null;
  }
  function restoreUpstreamPopupSourceBlocks() {
    releaseCoursewarePlayer();
    try {
      if (popupInteractionBlocked && typeof isInteraction !== 'undefined' && isInteraction === 'off') {
        isInteraction = popupInteractionValue;
      }
    } catch {}
    popupInteractionBlocked = false; popupInteractionValue = undefined;
  }
  function playerPopupAction() {
    const signBoxes = '.ccSignWrap, #signModal, #qiandaoModal, .sign-modal, .qiandao-modal, .sign-popup, .qiandao-popup, .study_diaog, .sign-in-menu';
    const popupBoxes = signBoxes + ', .layer_tips, .layui-layer, .modal, .popup, .dialog, .overlay, [role="dialog"]';
    for (const button of d.querySelectorAll('button, a, input[type="button"], input[type="submit"], [role="button"], .ccSignWrapBtn, .signBtn, .btn_sign, #signBtn, #qiandaoBtn, .sign-in-btn, .qiandao-btn, .pv-ask-skip, .close, .modal-close, [aria-label="关闭"], [onclick]')) {
      if (!button.checkVisibility({ visibilityProperty: true, opacityProperty: true }) ||
          panel?.contains(button) || tokenGuide?.contains(button)) continue;
      const caption = (button.matches('input') ? button.value : text(button)).replace(/\s/g, '');
      const help = /^\s*(?:window\.)?closeBangZhu\s*\(\s*\)\s*;?\s*$/.test(button.getAttribute('onclick') || '');
      const skip = button.matches('.pv-ask-skip');
      const sign = button.matches('.ccSignWrapBtn, .signBtn, .btn_sign, #signBtn, #qiandaoBtn, .sign-in-btn, .qiandao-btn') ||
        /^(?:点击|立即|我要)?签到[！!。]?$/.test(caption);
      const signClose = button.closest(signBoxes) && button.matches('.close, .modal-close, [aria-label="关闭"], [onclick*="close"]');
      if (!help && !skip && !sign && !signClose) continue;
      let box = button.closest(popupBoxes);
      if (skip) {
        box = null;
        for (let parent = button.parentElement; parent && parent !== d.body; parent = parent.parentElement) {
          if (parent.querySelector('video')) break;
          if ([...parent.querySelectorAll('.pv-ask-head')].some(head => head.checkVisibility({ visibilityProperty: true, opacityProperty: true }))) {
            box = parent; break;
          }
        }
      } else if (!box && help) {
        for (let parent = button.parentElement; parent && parent !== d.body; parent = parent.parentElement) {
          if (parent.querySelector('video')) break;
          if (/帮助|使用说明/.test(text(parent))) { box = parent; break; }
        }
      }
      if (!box || box === d.body || box.querySelector('video')) continue;
      const message = text(box).replace(/\s/g, '');
      if (/验证码|人机|安全验证|请重新(?:登录|登陆)|(?:登录|登陆)(?:已)?(?:过期|失效)|课程学习存在异常|检测到.*(?:异常|插件)|账号.*(?:封禁|异常)|支付|扣费|充值|协议|同意/.test(message) ||
          (!help && /考试|交卷/.test(message)) ||
          box.querySelector('input:not([type="button"]):not([type="submit"]):not([type="hidden"]):not([type="radio"]):not([type="checkbox"]), textarea, select, [contenteditable="true"], iframe')) continue;
      return { button, box };
    }
    return null;
  }
  function classroomAction() {
    const visible = el => el?.checkVisibility({ visibilityProperty: true, opacityProperty: true }) &&
      !el.closest('[hidden], [aria-hidden="true"]');
    const usable = el => visible(el) && !el.closest(':disabled, [disabled], [aria-disabled="true"], [inert], .disabled, .is-disabled') &&
      w.getComputedStyle(el).pointerEvents !== 'none';
    const boxes = '.pv-ask-modal-wrap, .pv-ask-modal, .pv-ask-modal-answer, .ccQuestionBox, .ccRightTips, .ccWrongTips, dialog, [role="dialog"], .modal, .popup, .dialog, .layui-layer';
    for (const node of d.querySelectorAll(boxes + ', .pv-ask-head')) {
      const box = node.matches('.pv-ask-head') ? node.closest(boxes) || node.parentElement : node;
      if (!box || box === d.body || !visible(box) || box.querySelector('video, iframe') ||
          panel?.contains(box) || tokenGuide?.contains(box)) continue;
      const native = box.matches('.pv-ask-modal-wrap, .pv-ask-modal, .pv-ask-modal-answer, .ccQuestionBox, .ccRightTips, .ccWrongTips');
      if (!native && !/课堂问答|随堂问答/.test(text(box).replace(/\s/g, ''))) continue;
      const outcome = '.pv-ask-modal-answer, .ccRightTips, .ccWrongTips';
      const result = box.matches(outcome) ? box : [...box.querySelectorAll(outcome)].find(visible);
      if (result) {
        const actions = [...result.querySelectorAll('button, a, [role="button"], input[type="button"], #rightBtn, #wrongBtn')].filter(usable);
        if (huayiClassroomVerdict(result) === 'wrong') {
          const ambiguous = /(?:回答|作答|答题)正确|答对了|支付|扣费|充值|考试|交卷/.test(text(result).replace(/\s/g, ''));
          const retries = ambiguous ? [] : actions.filter(el => /^(?:重新作答|重新答题|重新回答|重答|再答一次|再试一次)$/.test(
            (el.value || text(el)).replace(/\s/g, '')));
          return { box: result, question: true, feedback: true, retry: retries.length === 1 ? retries[0] : null };
        }
        const button = actions.find(el => (el.matches('.pv-ask-default[data-type="close"]') ||
            /^(?:继续播放|继续观看|继续学习|回看知识点|关闭|知道了|我知道了|继续)$/.test((el.value || text(el)).replace(/\s/g, ''))));
        return button ? { box: result, button, feedback: true } :
          { box: result, question: true, feedback: true };
      }
      const controls = '.pv-ask-form, .pv-ask-submit, .ccQuestionList, #ccQuestionSubmit, input[type="radio"], input[type="checkbox"], [role="radio"]';
      if (![...box.querySelectorAll(controls)].some(visible)) continue;
      const skip = [...box.querySelectorAll('.pv-ask-skip, #ccJumpOver')].find(el => usable(el) &&
        /^跳过(?:本题|此题)?$/.test((el.value || text(el)).replace(/\s/g, '')));
      return skip ? { box, button: skip } : { box, question: true, quiz: huayiClassroomQuestion(box, visible, usable) };
    }
    return null;
  }
  function platformReminder() {
    const classroom = classroomAction();
    if (classroom) return classroom;
    for (const button of d.querySelectorAll('button, a, input[type="button"], input[type="submit"], [role="button"], .rig_btn, [onclick]')) {
      if (!/^(?:好的[，,]?)?我?知道了[！!。]?$/.test((button.matches('input') ? button.value : text(button)).replace(/\s/g, '')) ||
          !button.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || panel?.contains(button)) continue;
      const progressTip = button.closest('#div_processbar_tip');
      if (progressTip && (!button.matches('input.rig_btn[type="button"]') ||
          button.closest('[hidden], [aria-hidden="true"], [aria-disabled="true"], [inert], [disabled]') ||
          w.getComputedStyle(button).pointerEvents === 'none')) continue;
      const candidateBox = button.closest('.layer_tips, .layui-layer, .modal, .popup, .dialog, [role="dialog"]');
      const knownBox = candidateBox && text(candidateBox).replace(/\s/g, '').length <= 500 ? candidateBox : null;
      for (let box = knownBox || button.parentElement; box && box !== d.body; box = knownBox ? null : box.parentElement) {
        const message = text(box).replace(/\s/g, '');
        if (message.length > 500) break;
        // Huayi's progress reminder only hides the dialog. Resume through the normal player path.
        const friendly = progressTip ?
          message.replace(/[，,。！!~～]/g, '') === '温馨提示同学继续教育规定观看课件不能拖拽需要您完整地学完耐心地听辛苦了' :
          (message.includes('学习路上，您不是孤单一人') && message.includes('我们一直在这里陪伴您')) ||
          (message.includes('看到您这么专注') && message.includes('疲劳学习')) ||
          (message.includes('您真的很棒') && message.includes('但别忘了') && message.includes('休息是为了更好地出发')) ||
          (message.includes('感谢您的努力') && message.includes('劳逸结合') && message.includes('保持好状态')) ||
          (knownBox && /学习|休息|疲劳|劳逸结合/.test(message));
        if (message.includes('温馨提示') && friendly &&
            !/验证|登录|登陆|考试|答题|题目|交卷|人机|检测|异常|账号|账户|封禁|授权|支付|扣费|充值|协议|同意|签到|打卡|在场|身份/.test(message) &&
            !box.querySelector('input:not([type="button"]):not([type="submit"]):not([type="hidden"]), textarea, select, [contenteditable="true"]')) {
          return { button, box };
        }
      }
    }
    return playerPopupAction();
  }
  function handlePlatformReminder() {
    let reminder = platformReminder();
    if (reminder?.feedback && videoAuthorization?.classroomFeedback(reminder.box, reminder.retry)) return true;
    if (!reminder?.quiz && videoAuthorization?.waitingForRetry()) return true;
    if (reminder?.question) {
      // The player can pause before or after the question becomes visible. Do not time out a learner's answer.
      const video = currentVideo();
      if (!reminderRecovery?.question || reminderRecovery.box !== reminder.box || reminderRecovery.video !== video) {
        reminderRecovery = { ...reminder, video, context: videoContext(video), href: w.location.href, epoch };
        mediaPauseIntent = null;
        if (videoPauseTimer !== null) w.clearTimeout(videoPauseTimer);
        videoPauseTimer = null;
        if (video && !video.paused && !video.ended) {
          try { video.pause(); } catch { /* The site still controls the question. */ }
        }
      }
      const quizMessage = reminder.quiz && videoAuthorization?.classroomStep(reminder.quiz);
      say(quizMessage || (reminder.feedback ? '请确认课堂问答结果，关闭后自动续播。' : '课堂问答待作答，请选择并提交，结束后自动续播。'));
      return true;
    }
    const pendingBox = reminderRecovery?.box;
    if (!reminderRecovery?.question && pendingBox?.isConnected && pendingBox.checkVisibility({ visibilityProperty: true, opacityProperty: true }) &&
        (reminderRecovery.attempted || !reminder || reminder.box !== pendingBox)) reminder = reminderRecovery;
    if (reminder) {
      const context = videoContext(activeVideo);
      if (reminderRecovery?.button !== reminder.button) {
        reminderRecovery = { video: activeVideo, context, href: w.location.href, epoch, at: Date.now(), attempted: false, button: reminder.button, box: reminder.box };
      }
      const now = Date.now();
      // A disconnected acknowledgement is uncertain; wait without sending another click.
      if (w.navigator.onLine === false) {
        reminderRecovery.offlineAt ??= now;
        noteBuffering(activeVideo);
        say('网络已断开，等待恢复后确认平台提示。');
        return true;
      }
      if (reminderRecovery.offlineAt != null) {
        reminderRecovery.at += now - reminderRecovery.offlineAt;
        reminderRecovery.offlineAt = null;
      }
      if (!reminderRecovery.attempted && !reminder.button.matches(':disabled, [aria-disabled="true"]') &&
          !reminder.button.closest('[inert]')) {
        reminderRecovery.attempted = true;
        try { reminder.button.click(); } catch { /* Wait for confirmation or stop below. */ }
        if (!alive || !enabled || navigating || pageAway || restoreWatchers || !reminderRecovery) return true;
        reminder = platformReminder();
      }
      const box = reminderRecovery?.box;
      if (reminder || (box?.isConnected && box.checkVisibility({ visibilityProperty: true, opacityProperty: true }))) {
        if (Date.now() - reminderRecovery.at >= 5000) stop('平台提醒未能关闭，请手动确认后继续。', false);
        else say('正在确认平台提示，关闭后继续播放…');
        return true;
      }
    }
    if (reminderRecovery) {
      const recovery = reminderRecovery;
      reminderRecovery = null;
      const video = recovery.video;
      if (recovery.epoch === epoch && recovery.href === w.location.href && video === activeVideo &&
          video?.isConnected && recovery.context === videoContext(video) && video.paused && !video.ended) {
        playTried.delete(video);
        if (buffering?.video === video && buffering.context === recovery.context) buffering.retried = false;
      }
    }
    return false;
  }
  function rememberMediaPauseIntent(event) {
    const video = currentVideo();
    const player = video?.closest('#player') || video?.parentElement;
    if (!event.isTrusted || !enabled || !video?.isConnected ||
        panel?.contains(event.target) || !player?.contains(event.target)) return;
    if (video.paused) {
      if (event.type === 'pointerdown' || [' ', 'Enter'].includes(event.key)) {
        const control = event.target.closest('button, [role="button"], [title], [aria-label]');
        const label = control?.getAttribute('aria-label') || control?.getAttribute('title') || text(control);
        if (/暂停|\bpause\b/i.test(label) && !/^播放|^play\b/i.test(label)) pauseByUser('已暂停；点击“开始 / 继续”恢复。', false);
      }
      return;
    }
    if (event.type === 'keydown' && (![' ', 'k', 'K', 'MediaPlayPause'].includes(event.key) ||
        event.target.closest('input, textarea, select, [contenteditable]'))) return;
    mediaPauseIntent = { video, context: videoContext(video), at: Date.now() };
  }
  function noteBuffering(video) {
    if (!alive || !enabled || pageAway || restoreWatchers || navigating ||
        video !== activeVideo || !video?.isConnected || videoFinished(video)) return;
    const context = videoContext(video);
    if (buffering?.video !== video || buffering.context !== context) buffering = { video, context, epoch, href: w.location.href, retried: false, retryAt: 0,
      time: video.currentTime, online: w.navigator.onLine !== false, ready: !video.error && video.readyState >= 3 };
    else {
      buffering.time = video.currentTime;
      if (w.navigator.onLine === false) buffering.online = false;
      if (video.error || video.readyState < 3) buffering.ready = false;
    }
    tick();
  }
  function onNetworkChange() {
    if (w.navigator.onLine === false) noteBuffering(activeVideo);
    else if (buffering) tick();
  }
  function handleBuffering(video) {
    const context = videoContext(video);
    if (buffering && (buffering.video !== video || buffering.context !== context || buffering.epoch !== epoch || buffering.href !== w.location.href || videoFinished(video))) {
      buffering = null;
    }
    if (!buffering && !videoFinished(video) && w.navigator.onLine === false) { activeVideo = video; noteBuffering(video); }
    if (!buffering) return false;
    if (video.error && [3, 4].includes(video.error.code)) {
      stop('视频解码失败或格式不受支持，请检查播放器后继续。', false);
      return true;
    }
    const online = w.navigator.onLine !== false;
    const ready = !video.error && video.readyState >= 3;
    if ((online && !buffering.online) || (ready && !buffering.ready)) buffering.retried = false;
    buffering.online = online; buffering.ready = ready;
    if (online && ready) {
      if (!video.paused && video.currentTime > buffering.time + 0.1) { buffering = null; return false; }
      if (video.paused && !buffering.retried && Date.now() >= buffering.retryAt) {
        buffering.retried = true;
        buffering.retryAt = Date.now() + 2000;
        playTried.delete(video);
        bindVideo(video);
        if (!enabled) return true;
      }
    }
    say(!online ? '网络已断开，等待网络恢复后继续播放。' :
      video.error ? '视频网络加载失败，等待播放器恢复；也可暂停后重新开始。' : '视频缓冲中，等待数据恢复后继续播放。');
    return true;
  }
  function onVideoPause(video) {
    if (!alive || !enabled || video !== currentVideo() || !video.paused || videoFinished(video) || pageAway || restoreWatchers) return;
    if (reminderRecovery?.question || classroomAction()) { tick(); return; }
    const context = videoContext(video);
    if (mediaPauseIntent?.video === video && mediaPauseIntent.context === context && Date.now() - mediaPauseIntent.at < 1000) {
      pauseByUser('已暂停；点击“开始 / 继续”恢复。', false);
      return;
    }
    if (platformReminder()) { tick(); return; }
    if (d.visibilityState === 'hidden') {
      const recoveryPending = recoveryVideo?.video === video && recoveryVideo.context === context &&
        recoveryVideo.href === w.location.href;
      recoveryVideo = { video, context, href: w.location.href, loading: false };
      if (!recoveryPending) {
        playTried.delete(video);
        bindVideo(video);
      }
      syncBackgroundKeepalive();
      return;
    }
    if (buffering?.video === video || w.navigator.onLine === false) { noteBuffering(video); return; }
    if (videoPauseTimer !== null) w.clearTimeout(videoPauseTimer);
    const pauseEpoch = epoch, href = w.location.href;
    // The platform can pause media just before inserting its reminder.
    videoPauseTimer = w.setTimeout(() => {
      videoPauseTimer = null;
      if (!alive || !enabled || pauseEpoch !== epoch || href !== w.location.href ||
          video !== activeVideo || !video.isConnected || videoContext(video) !== context || !video.paused || video.ended || pageAway || restoreWatchers) return;
      if (platformReminder()) tick();
      else if (buffering?.video === video || w.navigator.onLine === false) noteBuffering(video);
      else pauseByUser('已暂停；点击“开始 / 继续”恢复。', false);
    }, 300);
  }
  function bindVideo(video, allowPlay = true) {
    const context = videoContext(video);
    activeVideo = video;
    video.defaultMuted = true; video.muted = true; video.volume = 0;
    if (!bound.has(video)) {
      const handlers = [
        ...['waiting', 'stalled', 'error'].map(name => [name, () => noteBuffering(video)]),
        ['canplay', () => {
          if (buffering?.video === video && !video.paused && !video.error && w.navigator.onLine !== false) buffering = null;
          tick();
        }],
        ['playing', () => {
          if (buffering?.video === video && !video.paused) buffering = null;
          if (recoveryVideo?.video === video && recoveryVideo.context === context && !video.paused) recoveryVideo = null;
          tick();
        }]
      ];
      for (const [name, handler] of handlers) video.addEventListener(name, handler);
      bound.set(video, handlers);
    }
    if (allowPlay && !videoFinished(video) && video.paused && !playTried.has(video)) {
      playTried.add(video);
      const attemptEpoch = epoch;
      const attempt = {};
      playAttempts.set(video, attempt);
      try {
        const result = video.play();
        result?.catch(error => {
          if (!alive || !enabled || attemptEpoch !== epoch || playAttempts.get(video) !== attempt ||
              video !== activeVideo || !video.isConnected || videoContext(video) !== context) return;
          if (error?.name === 'AbortError') {
            if (video.readyState < 3 || video.networkState === 2 || w.navigator.onLine === false) noteBuffering(video);
            else if (video.paused) onVideoPause(video);
          } else if (error?.name === 'NetworkError') noteBuffering(video);
          else stop('浏览器或播放器未允许播放，请点击播放器后继续。', false);
        });
      } catch { stop('播放器暂未就绪，请点击播放器后继续。', false); }
    }
  }
  function tick() {
    if (!alive || busy || navigating || pageAway || frozen || restoreWatchers || !d.body) return;
    busy = true;
    try {
      const kind = pageKind(w.location.href);
      if (kind === 'video') applyUpstreamPopupSourceBlocks();
      if (kind === 'video' && handleLoginNotice()) return;
      const fresh = readCourses();
      if (fresh.length && (kind === 'list' || kind === 'video')) {
        items = fresh;
        if (kind === 'list') { home = w.location.href; scope = cid; }
        save();
      }
      if (kind === 'exam') {
        const parsed = parseQuestions(); hints = parsed.hints; questionError = parsed.error;
        if (examPaused) { say('考试自动化已暂停。'); return; }
        say(!billingOrigin ? '当前域名未开放华医题库内测。' :
          examStatusMessage || questionError || (hints.length ? `已解析 ${hints.length} 题；单选/多选已转换为原题库格式。` : '等待考试题目加载…'));
        checkAutoExam?.(parsed);
        return;
      }
      if (kind === 'result') {
        continueAfterResult();
        return;
      }
      if (kind === 'list' && (readingTabAuthorization || tokenGuide?.open)) {
        say(readingTabAuthorization ? '正在读取本标签页的授权…' : '请验证 Token，或关闭弹窗继续学习。');
        return;
      }
      if (!enabled) { say(`已识别${kind === 'list' ? '课程列表' : '视频页'}，${items.length} 个课件；点击开始。`); return; }
      if (kind === 'list') {
        if (fresh.length) nextCourse();
        else if (Date.now() - startAt >= 30000) stop('课程列表未加载或结构未适配，请核对页面。', false);
        else waiting('等待课程列表加载…', startAt, 30000);
        return;
      }
      if (handlePlatformReminder()) return;
      const id = currentId();
      if (!id) { stop('当前地址缺少课件标识，请从课程列表重新进入。', false); return; }
      const current = fresh.find(item => item.id === id) ||
        items.find(item => item.id === id && item.id !== passedCourse && item.status === '待考试');
      const examEntry = billingOrigin && id !== passedCourse ? enterAvailableExam(fresh.some(item => item.id === id && item.status === '待考试')) : '';
      if (examEntry === 'entered') return;
      if (current?.status === '待考试' && id !== passedCourse) {
        if (billingOrigin) {
          waitPendingExam(id, fresh.some(item => item.id === id && item.status === '待考试'));
          return;
        }
        stop('当前课件待考试，请点击平台上的考试入口。', false);
        return;
      }
      pendingExam = null;
      if (current?.status === '已完成') {
        activeVideo = null;
        if (completedSince === null) completedSince = Date.now();
        const examPending = examEntry === 'pending';
        if (Date.now() - completedSince >= (examPending ? 45000 : 3000)) nextCourse();
        else if (examPending) waiting('课件已完成，等待平台开放考试入口…', completedSince, 45000);
        else say('课件已完成，正在核对是否需要考试…');
        return;
      }
      completedSince = null;
      const video = currentVideo();
      if (!video) {
        activeVideo = null;
        if (Date.now() - startAt >= 30000) stop('未找到可控制的视频，请手动确认播放器加载状态。', false);
        else waiting('等待播放器加载…', startAt, 30000);
        return;
      }
      // Only the current media element is muted/started; popup-source suppression is restored on destroy.
      if (handleBuffering(video)) return;
      bindVideo(video);
      if (!enabled) return;
      if (videoFinished(video)) {
        if (waitSince === null) waitSince = Date.now();
        if (Date.now() - waitSince >= 45000) stop('视频已结束，但平台尚未确认完成；已暂停切课，请核对学习记录。', false);
        else waiting('视频已结束，等待平台确认“已完成 / 待考试”…', waitSince, 45000);
      } else { waitSince = null; say('静音播放中；完成后等待平台确认再切课。'); }
    } finally { busy = false; syncBackgroundKeepalive(); }
  }
  function watch() {
    clearWatchers();
    timer = w.setInterval(tick, 1000);
    observer = new w.MutationObserver(mutations => {
      if (scheduled !== null || mutations.every(m => panel?.contains(m.target))) return;
      scheduled = w.setTimeout(() => { scheduled = null; tick(); }, 200);
    });
    observer.observe(d.body, { childList: true, subtree: true, attributes: true,
      attributeFilter: ['class', 'data-studystate', 'href', 'value', 'disabled', 'aria-disabled', 'hidden', 'inert', 'data-locked'] });
  }
  function start() {
    if (!alive || pageAway || frozen) return;
    if (loginExpired || handleLoginNotice()) return;
    pausedByUser = false;
    if (!requireVideoAuthorization()) return;
    hasRun = true; pendingExam = null;
    enabled = true; pausedByUser = false; restoreWatchers = false; recoveryVideo = null;
    epoch++; navigating = false; waitSince = completedSince = null; startAt = Date.now();
    for (const video of d.querySelectorAll('video')) playTried.delete(video);
    save(); watch(); tick();
  }
  function boot() {
    if (!alive || panel || !d.body) return;
    panel = d.createElement('section');
    panel.id = 'course-helper-dock';
    panel.setAttribute('translate', 'no');
    panel.setAttribute('aria-label', '课程助手控制台');
    panel.classList.add('notranslate');
    panel.innerHTML = huayiHelperView.dockMarkup;
    diagnosticExport.mount(panel);
    const style = d.createElement('style'); style.textContent = huayiHelperView.dockStyle; panel.prepend(style);
    const body = panel.querySelector('.helper-body');
    const toggle = panel.querySelector('[data-dock-toggle]');
    toggle.onclick = () => {
      body.hidden = !body.hidden;
      toggle.textContent = body.hidden ? '展开' : '收起';
      toggle.setAttribute('aria-expanded', String(!body.hidden));
      panel.toggleAttribute('data-collapsed', body.hidden);
      if (!body.hidden) toggle.removeAttribute('data-notice');
    };
    const kind = pageKind(w.location.href);
    statusEl = d.createElement('button');
    statusEl.type = 'button';
    statusEl.className = 'helper-status';
    Object.assign(statusEl.style, kind === 'exam' ? huayiHelperView.examStatusStyle : huayiHelperView.courseStatusStyle);
    panel.querySelector('.helper-status-slot').append(statusEl);
    d.body.append(panel);
    for (const event of ['click', 'change', 'input', 'keydown']) panel.addEventListener(event, e => e.stopPropagation());

    const courseEntry = w.location.pathname.toLowerCase() === '/pages/course.aspx';
    if (billingOrigin && (kind === 'exam' || kind === 'video' || courseEntry)) {
      mountBilling(panel.querySelector('.helper-billing-slot'), kind === 'exam', kind === 'exam' || courseEntry);
    } else {
      panel.querySelector('.helper-payment-links').hidden = true;
      panel.querySelector('[data-dock-license-change]').hidden = true;
    }
    if (billingOrigin && kind === 'exam') {
      examSubmission = watchHuayiExamSubmission(w, () => examPaused || tokenGuide?.open);
      statusEl.onclick = () => {
        examPaused = !examPaused;
        if (examPaused) examSubmission.resetDelay();
        if (!examPaused) {
          const fill = resumeExamFill;
          resumeExamFill = null;
          fill?.();
          examSubmission.scheduleCheck();
        }
        tick();
      };
    } else if (kind === 'video' || kind === 'list') {
      statusEl.onclick = () => enabled ? pauseByUser('已暂停。') : start();
    }
    if (kind === 'video') {
      applyUpstreamPopupSourceBlocks();
      scheduleUserActivity(30 * 1000 + Math.random() * 60 * 1000 + 5 * 60 * 1000 + Math.random() * 5 * 60 * 1000);
      d.addEventListener('play', holdExpiredPlayback, true);
      d.addEventListener('play', onVideoPlay, true);
      d.addEventListener('pause', onMediaPause, true);
      d.addEventListener('ended', onMediaEnded, true);
      d.addEventListener('loadstart', onMediaLoadStart, true);
      w.addEventListener('popstate', invalidateVideoStart);
      d.addEventListener('pointerdown', rememberMediaPlayIntent, true);
      d.addEventListener('keydown', rememberMediaPlayIntent, true);
      loginObserver = new w.MutationObserver(mutations => {
        const pending = pendingVideoStart;
        if (pending?.video && mutations.some(mutation => [...mutation.removedNodes].some(node => node.contains(pending.video)))) pendingVideoStart = null;
        if (!mutations.every(mutation => panel?.contains(mutation.target))) handleLoginNotice();
      });
      loginObserver.observe(d.body, { childList: true, subtree: true, characterData: true,
        attributes: true, attributeFilter: ['class', 'style', 'hidden', 'role'] });
      if (handleLoginNotice()) return;
    }
    if (kind === 'list') {
      const href = w.location.href;
      listRefreshTimer = w.setTimeout(() => {
        listRefreshTimer = null;
        if (!alive || pageAway || frozen || enabled || pausedByUser || navigating || w.location.href !== href ||
            w.navigator.onLine === false || readingTabAuthorization || panel.querySelector('.helper-billing button:disabled') ||
            d.activeElement?.matches('input, textarea, select, [contenteditable="true"]')) return;
        const blockers = d.querySelectorAll('dialog[open], .layui-layer, .el-message-box, .el-dialog, [role="dialog"], [role="alertdialog"], input[type="password"]');
        if ([...blockers].some(el => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }))) return;
        w.location.reload();
      }, 5 * 60 * 1000);
    }
    if (kind === 'face') {
      const href = w.location.href;
      listRefreshTimer = w.setTimeout(() => {
        listRefreshTimer = null;
        if (alive && w.location.href === href) w.location.reload();
      }, 5 * 60 * 1000);
    }
    if (kind === 'exam' || kind === 'result') { watch(); tick(); }
    else if (kind === 'face') say('刷脸验证页将在 5 分钟后自动刷新。');
    else if (enabled || (billingOrigin && kind === 'video' && currentVideo()?.paused === false && !currentVideo().ended)) start();
    else { watch(); tick(); }
    if (kind === 'video') {
      d.addEventListener('pointerdown', rememberMediaPauseIntent, true);
      d.addEventListener('keydown', rememberMediaPauseIntent, true);
      w.addEventListener('offline', onNetworkChange);
      w.addEventListener('online', onNetworkChange);
    }
  }
  function rememberPlayingVideo() {
    const context = videoContext(activeVideo);
    const loading = (buffering?.video === activeVideo && buffering.context === context) ||
      (reminderRecovery?.video === activeVideo && reminderRecovery.context === context);
    if (enabled && activeVideo?.isConnected && (!activeVideo.paused || loading) && !activeVideo.ended) {
      recoveryVideo = { video: activeVideo, context, href: w.location.href, loading };
    }
  }
  function suspend() {
    pageAway = true;
    invalidateVideoStart();
    rememberPlayingVideo();
    restoreWatchers ||= timer !== null;
    epoch++;
    clearWatchers();
    stopBackgroundKeepalive();
  }
  function freeze() {
    if (pageAway || pageKind(w.location.href) === 'exam') return;
    frozen = true;
    if (timer === null && !pendingVideoStart) return;
    rememberPlayingVideo();
    restoreWatchers = true;
    clearWatchers();
    stopBackgroundKeepalive();
  }
  function scheduleRecovery(event) {
    if (event?.type === 'resume') { frozen = false; scheduleUserActivity(); }
    if (!alive || !panel || pageAway || frozen || navigating || pausedByUser || recoveryQueued ||
        pageKind(w.location.href) === 'exam' || (!restoreWatchers && timer === null)) return;
    recoveryQueued = true;
    Promise.resolve().then(() => {
      recoveryQueued = false;
      if (!alive || pageAway || frozen || navigating || pausedByUser || (!restoreWatchers && timer === null)) return;
      if (restoreWatchers) { restoreWatchers = false; watch(); }
      finishVideoAuthorization();
      if (d.visibilityState === 'visible' && recoveryVideo) {
        const { video, context, href, loading } = recoveryVideo;
        recoveryVideo = null;
        if (enabled && href === w.location.href && video === activeVideo &&
            video.isConnected && videoContext(video) === context && video.paused && !video.ended) {
          if (loading) noteBuffering(video);
          else playTried.delete(video);
        }
      }
      tick();
    });
  }
  function onVisibilityChange() {
    syncBackgroundKeepalive();
    if (d.visibilityState === 'hidden') rememberPlayingVideo();
    else scheduleRecovery();
  }
  function resume(event) {
    if (!event.persisted) return;
    pageAway = false;
    frozen = false;
    scheduleUserActivity();
    if (!alive || !panel || !restoreWatchers || pausedByUser) return;
    if (pageKind(w.location.href) === 'exam') { restoreWatchers = false; watch(); tick(); }
    else scheduleRecovery();
  }
  function destroy() {
    diagnosticExport.destroy();
    alive = false; epoch++; clearWatchers(); panel?.remove();
    restoreUpstreamPopupSourceBlocks();
    if (listRefreshTimer !== null) w.clearTimeout(listRefreshTimer);
    clearUserActivity();
    loginObserver?.disconnect(); loginObserver = null;
    d.removeEventListener('play', holdExpiredPlayback, true);
    d.removeEventListener('play', onVideoPlay, true);
    d.removeEventListener('pause', onMediaPause, true);
    d.removeEventListener('ended', onMediaEnded, true);
    d.removeEventListener('loadstart', onMediaLoadStart, true);
    w.removeEventListener('popstate', invalidateVideoStart);
    d.removeEventListener('pointerdown', rememberMediaPlayIntent, true);
    d.removeEventListener('keydown', rememberMediaPlayIntent, true);
    if (tokenGuide?.open) tokenGuide.close();
    tokenGuide?.remove();
    examSubmission?.stop();
    stopBackgroundKeepalive();
    d.removeEventListener('DOMContentLoaded', boot);
    d.removeEventListener('pointerdown', rememberMediaPauseIntent, true);
    d.removeEventListener('keydown', rememberMediaPauseIntent, true);
    w.removeEventListener('offline', onNetworkChange);
    w.removeEventListener('online', onNetworkChange);
    d.removeEventListener('freeze', freeze);
    d.removeEventListener('resume', scheduleRecovery);
    d.removeEventListener('visibilitychange', onVisibilityChange);
    w.removeEventListener('focus', scheduleRecovery);
    w.removeEventListener('pagehide', suspend); w.removeEventListener('pageshow', resume);
    if (guardedDocumentAddEventListener && d.addEventListener === guardedDocumentAddEventListener) {
      try {
        if (documentAddEventListenerDescriptor) Object.defineProperty(d, 'addEventListener', documentAddEventListenerDescriptor);
        else delete d.addEventListener;
      } catch {}
    }
    if (w.__courseHelperHuayi === api) delete w.__courseHelperHuayi;
  }
  const api = { version: SCRIPT_VERSION, destroy, stop: () => pauseByUser('已暂停。'),
    snapshot: () => ({ platform: 'huayi_cme', page: pageKind(w.location.href), enabled,
      courses: JSON.parse(JSON.stringify(items)), questionHints: JSON.parse(JSON.stringify(hints)), questionError }),
    parseQuestions: () => {
      const { hints, error } = parseQuestions();
      return { hints, error };
    }, readCourses, pageKind };
  w.__courseHelperHuayi = api;
  w.addEventListener('pagehide', suspend); w.addEventListener('pageshow', resume);
  w.addEventListener('focus', scheduleRecovery);
  d.addEventListener('freeze', freeze);
  d.addEventListener('resume', scheduleRecovery);
  d.addEventListener('visibilitychange', onVisibilityChange);
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
  return api;
}

// Native exam submission shares the pause state without calling the question bank.
function watchHuayiExamSubmission(w, isPaused) {
  const { document, location, sessionStorage } = w;
  const examUrl = location.href;
  const attemptKey = `huayi-completed-submit:${location.pathname}${location.search}`;
  const questionSelector = 'input[type="radio"], input[type="checkbox"]';
  const visibilityOptions = { visibilityProperty: true, opacityProperty: true };
  let scheduled, attemptedHere = false, answersCompletedAt = 0;

  function allQuestionsAnswered(form) {
    const answers = new Map();
    const questionTables = new Set([...form.querySelectorAll('table.tablestyle')]
      .filter(table => table.checkVisibility(visibilityOptions)));
    for (const control of form.elements) {
      if (!control.matches(questionSelector) || !control.checkVisibility(visibilityOptions)) continue;

      const table = control.closest('table.tablestyle');
      questionTables.delete(table);
      const group = control.type === 'radio' ? control.name : control.closest('[data-question-id]') || table;
      if (!group) return false;

      const answered = control.checked && !control.matches(':disabled');
      answers.set(group, answers.get(group) || answered);
    }
    return questionTables.size === 0 && answers.size > 0 && Array.from(answers.values()).every(Boolean);
  }

  function findSubmitConfirmation() {
    const dialogs = document.querySelectorAll('.layui-layer, .el-message-box, dialog[open], [role="dialog"], [role="alertdialog"]');
    for (const dialog of dialogs) {
      if (!dialog.checkVisibility(visibilityOptions)) continue;
      const message = dialog.querySelector('.layui-layer-content, .el-message-box__message, p');
      const prompt = (message?.textContent || '').replace(/\s+/g, '').replace(/[？?。！!]$/, '');
      if (!/^(?:请确认是否交卷|是否交卷|(?:请|您)?(?:确认|确定)(?:要)?(?:交卷|提交(?:本次|当前)?试卷)(?:吗)?)$/.test(prompt)) continue;

      const button = [...dialog.querySelectorAll('button, [role="button"], a.layui-layer-btn0')].find(el =>
        /^(确认|确定|确认交卷|确定交卷)$/.test(el.textContent.trim()) &&
        !el.closest(':disabled, [aria-disabled="true"], [inert]') && el.checkVisibility(visibilityOptions));
      if (button) return button;
    }
    return null;
  }

  function submitIfComplete() {
    if (location.href !== examUrl || isPaused()) { answersCompletedAt = 0; return; }
    if (attemptedHere) {
      const confirmation = findSubmitConfirmation();
      if (confirmation) {
        stop();
        confirmation.click();
      }
      return;
    }
    if (sessionStorage.getItem(attemptKey) || findSubmitConfirmation()) return;

    const button = document.querySelector(
      'input[type="image"][name="btn_submit"], ' +
      'input[type="submit"][name="btn_submit"], ' +
      'button[name="btn_submit"]'
    );
    if (!button?.form || button.type === 'reset' || button.closest(':disabled, [aria-disabled="true"], [inert]') ||
        !button.checkVisibility(visibilityOptions) || w.getComputedStyle(button).pointerEvents === 'none' ||
        !allQuestionsAnswered(button.form)) { answersCompletedAt = 0; return; }
    if (!answersCompletedAt) answersCompletedAt = Date.now();
    if (Date.now() - answersCompletedAt < 3000) { scheduleCheck(); return; }

    sessionStorage.setItem(attemptKey, '1');
    attemptedHere = true;
    button.click();
  }

  function scheduleCheck() {
    w.clearTimeout(scheduled);
    if (attemptedHere) { scheduled = w.setTimeout(submitIfComplete, 500); return; }
    if (isPaused()) { answersCompletedAt = 0; return; }
    const button = document.querySelector(
      'input[type="image"][name="btn_submit"], ' +
      'input[type="submit"][name="btn_submit"], ' +
      'button[name="btn_submit"]'
    );
    const complete = button?.form && button.type !== 'reset' &&
      !button.closest(':disabled, [aria-disabled="true"], [inert]') &&
      button.checkVisibility(visibilityOptions) && w.getComputedStyle(button).pointerEvents !== 'none' &&
      allQuestionsAnswered(button.form);
    if (!complete) { answersCompletedAt = 0; return; }
    if (!answersCompletedAt) answersCompletedAt = Date.now();
    scheduled = w.setTimeout(submitIfComplete, Math.max(0, answersCompletedAt + 3000 - Date.now()));
  }

  function resetDelay() {
    w.clearTimeout(scheduled);
    if (!attemptedHere) answersCompletedAt = 0;
  }

  function onChange(event) {
    if (event.target instanceof w.HTMLInputElement && event.target.matches(questionSelector)) {
      answersCompletedAt = 0;
      scheduleCheck();
    }
  }

  function stop() {
    w.clearTimeout(scheduled);
    observer.disconnect();
    document.removeEventListener('change', onChange, true);
  }

  const observer = new w.MutationObserver(records => {
    if (records.some(({ target }) => !target.closest('#course-helper-dock, #course-helper-license-guide'))) scheduleCheck();
  });
  if (!sessionStorage.getItem(attemptKey)) {
    document.addEventListener('change', onChange, true);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'checked', 'disabled', 'aria-disabled', 'inert', 'open'] });
    scheduleCheck();
  }
  return { scheduleCheck, resetDelay, stop };
}
// HUAYI ADAPTER END

// JUMING ADAPTER START
// Platform selectors are based on the audited v5.8.4 userscript; live pages still need field verification.
function startJumingAdapter(w, parseHints, createBillingClient, journal, validLicenseFormat,
  tokenBalanceTransport, tokenVerificationMessages, billingFetch) {
  const d = w.document;
  const jumingHelperView = {"version":"5.5.56.1101","courseStatusStyle":{"position":"fixed","right":"22px","top":"50%","transform":"translateY(-50%)","zIndex":"2147483647","minWidth":"205px","maxWidth":"360px","padding":"14px 16px","border":"0","borderRadius":"10px","color":"#fff","fontSize":"15px","lineHeight":"1.5","fontWeight":"600","whiteSpace":"normal","boxShadow":"0 5px 18px rgba(0,0,0,.25)","cursor":"pointer"},"examStatusStyle":{"position":"fixed","right":"18px","bottom":"18px","zIndex":"2147483647","padding":"10px 14px","color":"#fff","background":"#1677ff","borderRadius":"8px","fontSize":"14px","lineHeight":"1.5","boxShadow":"0 4px 14px rgba(0,0,0,.25)"},"dockStyle":"\n      #course-helper-dock { position:fixed;right:16px;top:72px;width:300px;max-width:calc(100vw - 24px);z-index:2147483647;color:#24334b;background:#f8fafc;border:1px solid #dce4ee;border-radius:18px;box-shadow:0 12px 40px #172b4d24;font:13px/1.6 system-ui,\"Microsoft YaHei\",sans-serif;overflow:hidden;text-align:left;color-scheme:light; }\n      #course-helper-dock, #course-helper-dock * { box-sizing:border-box; }\n      #course-helper-dock[hidden] { display:none!important; }\n      #course-helper-dock .helper-head { display:flex;align-items:center;justify-content:space-between;padding:14px 16px;background:#fff;border-bottom:1px solid #e8edf4; }\n      #course-helper-dock .helper-title { font-size:15px;font-weight:750;color:#14253f; }\n      #course-helper-dock .helper-subtitle { font-size:11px;color:#77869b;letter-spacing:.5px; }\n      #course-helper-dock button { font:inherit;cursor:pointer;transition:filter .15s; }\n      #course-helper-dock button:hover { filter:brightness(.95); }\n      #course-helper-dock button:focus-visible, #course-helper-dock input:focus-visible, #course-helper-dock summary:focus-visible { outline:2px solid #4f7cff;outline-offset:2px; }\n      #course-helper-dock [data-dock-toggle] { padding:5px 10px;background:#eef3fb;color:#466080;border:0;border-radius:8px;font-size:12px; }\n      #course-helper-dock .helper-body { padding:12px;max-height:calc(100dvh - 230px);overflow:auto;overscroll-behavior:contain; }\n      #course-helper-dock .helper-body[hidden] { display:none; }\n      #course-helper-dock .helper-status-slot:empty { display:none; }\n      #course-helper-dock .helper-status-slot:not(:empty)::before { content:'运行状态';display:block;font-size:11px;font-weight:650;color:#75839a;margin:0 0 7px 2px; }\n      #course-helper-dock .helper-status { position:static!important;transform:none!important;min-width:0!important;max-width:none!important;width:100%!important;margin:0 0 10px!important;padding:11px 13px!important;box-shadow:none!important;border:0!important;border-radius:10px!important;font-size:12px!important;line-height:1.7!important;white-space:pre-wrap!important;text-align:left!important;overflow-wrap:anywhere; }\n      #course-helper-dock .helper-pause-slot { padding:0 12px 12px;background:#f8fafc; }\n      #course-helper-dock .helper-pause-slot:empty { display:none; }\n      #course-helper-dock .helper-pause { position:static!important;min-width:0!important;width:100%!important;padding:10px 12px!important;border-radius:10px!important;font-size:13px!important;box-shadow:none!important; }\n      #course-helper-dock .helper-billing { position:static!important;width:auto!important;max-height:none!important;overflow:visible!important;background:#fff!important;color:#24334b!important;padding:12px!important;border:1px solid #e3eaf3!important;border-radius:12px!important;font:inherit!important; }\n      #course-helper-dock .helper-billing summary { cursor:pointer;font-weight:700;color:#264772;margin-bottom:10px; }\n      #course-helper-dock .helper-billing label { display:block;font-size:12px;color:#697a92; }\n      #course-helper-dock .helper-billing input { display:block;width:100%!important;margin:5px 0 10px;padding:9px 10px;background:#f8fafc;border:1px solid #dce4ef;border-radius:8px;color:#172b4d;font:inherit; }\n      #course-helper-dock .helper-billing div:has(>button) { display:flex;gap:7px;margin:7px 0; }\n      #course-helper-dock .helper-billing button { flex:1;padding:8px 5px;border:1px solid #dfe7f2;border-radius:8px;background:#f5f8fd;color:#425b7c;font-size:12px; }\n      #course-helper-dock [data-license-inline][hidden] { display:none!important; }\n      #course-helper-dock [data-exam-retry][hidden] { display:none!important; }\n      #course-helper-dock [data-receipt-more][hidden] { display:none!important; }\n      #course-helper-dock .helper-receipt { border-bottom:1px solid #edf0f5;padding:8px 0;font-size:11px;white-space:pre-wrap;overflow-wrap:anywhere; }\n      #course-helper-dock [data-receipt-list] { max-height:210px;overflow:auto; }\n      #course-helper-dock [data-billing-detail] { font-size:11px;color:#66758a;margin-top:8px; }\n      #course-helper-dock .helper-billing [data-new] { color:#a66825; }\n      #course-helper-dock .helper-billing button:disabled { opacity:.45;cursor:wait; }\n      #course-helper-dock small { display:block;color:#8995a8;font-size:11px;line-height:1.65;margin-top:10px; }\n      #course-helper-dock [data-billing-status] { background:#f0f5ff;border-radius:8px;padding:10px;margin-top:10px;font-size:12px;color:#416087;line-height:1.7; }\n      @media(max-width:600px) { #course-helper-dock { right:8px;top:12px;width:280px; } #course-helper-dock .helper-body { max-height:calc(100dvh - 160px); } }\n      /* Compact edition: open by default, manual collapse stays respected. */\n      #course-helper-dock { top:auto;bottom:16px;right:12px;width:260px;border-radius:12px;box-shadow:0 4px 18px #172b4d1a; }\n      #course-helper-dock[data-collapsed] { width:180px; }\n      #course-helper-dock .helper-head { padding:7px 9px;gap:7px;min-height:42px;border-bottom:0; }\n      #course-helper-dock .helper-title { font-size:12px;font-weight:650;white-space:nowrap; }\n      #course-helper-dock [data-dock-toggle] { padding:4px 7px;white-space:nowrap;font-size:11px; }\n      #course-helper-dock [data-dock-toggle][data-notice]::after { content:'';display:inline-block;width:5px;height:5px;background:#315fee;border-radius:50%;margin-left:3px;vertical-align:middle; }\n      #course-helper-dock .helper-pause-slot { padding:0;background:none;margin-left:auto; }\n      #course-helper-dock .helper-pause { padding:4px 8px!important;font-size:11px!important;border-radius:6px!important;white-space:nowrap;line-height:1.6!important;font-weight:500!important; }\n      #course-helper-dock .helper-body { padding:0 9px 9px;max-height:min(360px,calc(100dvh - 224px)); }\n      #course-helper-dock .helper-status-slot:not(:empty)::before { display:none; }\n      #course-helper-dock .helper-status { margin:0 0 7px!important;padding:7px 9px!important;font-size:11px!important;line-height:1.5!important;border-radius:7px!important;max-height:100px;overflow:auto; }\n      #course-helper-dock .helper-billing { padding:9px!important;border-radius:8px!important; }\n      #course-helper-dock .helper-billing summary { margin-bottom:6px;font-size:12px; }\n      #course-helper-dock .helper-billing input { padding:6px 8px;margin:4px 0 7px; }\n      #course-helper-dock .helper-billing button { padding:6px 4px; }\n      #course-helper-dock .helper-advanced { margin-top:7px;border-top:1px solid #edf0f5;padding-top:5px; }\n      #course-helper-dock .helper-advanced summary { color:#8995a8;font-size:11px;font-weight:400;margin:0; }\n      #course-helper-dock [data-billing-status] { background:transparent;padding:0;margin-top:7px;font-size:11px;max-height:110px;overflow:auto; }\n      #course-helper-dock small { margin-top:6px; }\n      @media(max-width:600px) { #course-helper-dock { right:8px;bottom:8px;top:auto; } }\n      #course-helper-dock > .helper-status-slot:not(:empty) { padding:0 9px 7px; }\n      #course-helper-dock .helper-status { cursor:pointer!important;margin-bottom:0!important; }\n      #course-helper-dock .helper-status::after { content:attr(data-action);display:block;font-size:10px;opacity:.8;margin-top:3px; }\n      #course-helper-dock .helper-payment-links { display:flex;gap:8px;margin:5px 9px 9px;padding:8px 0 0;border-top:1px solid #dce5f5; }\n      #course-helper-dock .helper-payment-links a { display:flex;align-items:center;justify-content:center;flex:1;min-width:0;min-height:42px;padding:9px 4px;border:1px solid #2759db;border-radius:8px;color:#fff;background:#2759db;box-shadow:0 2px 6px #2759db26;text-align:center;text-decoration:none;font-size:12px;font-weight:700;white-space:nowrap; }\n      #course-helper-dock .helper-payment-links a:hover { background:#1f49bc;box-shadow:0 3px 8px #2759db38; }\n      #course-helper-dock .helper-payment-links a:focus-visible { outline:2px solid #4f7cff;outline-offset:2px; }\n      #course-helper-dock .helper-payment-links [hidden], #course-helper-license-guide .guide-payment-links [hidden] { display:none!important; }\n      #course-helper-dock [data-dock-license-change] { margin:0 9px 8px;padding:4px 7px;border:1px solid #dfe7f2;border-radius:8px;background:#eef3fb;color:#425b7c;font-size:11px; }\n    ","dockMarkup":"<header class=\"helper-head\"><span class=\"helper-title\">学习助手</span><button type=\"button\" data-dock-toggle aria-expanded=\"true\" aria-controls=\"course-helper-body\">收起</button></header><div class=\"helper-status-slot\"></div><nav class=\"helper-payment-links\" aria-label=\"Token 服务\"><a data-token-service=\"new\" href=\"https://api.axetk.icu/payment-test/portal/#new\" target=\"_blank\" rel=\"noopener noreferrer\">获取 Token</a><a data-token-service=\"topup\" href=\"https://api.axetk.icu/payment-test/portal/#topup\" target=\"_blank\" rel=\"noopener noreferrer\" title=\"自动填入当前 Token，付款前请核对\">Token 充值</a></nav><button type=\"button\" data-dock-license-change>更换 Token</button><div id=\"course-helper-body\" class=\"helper-body\"><div class=\"helper-billing-slot\"></div></div>","guideMarkup":"\n      <style>\n        #course-helper-license-guide { position:fixed;left:50%;top:50%;margin:0;transform:translate(-50%,-50%);width:360px;max-width:calc(100vw - 24px);max-height:calc(100dvh - 24px);overflow:auto;overscroll-behavior:contain;box-sizing:border-box;z-index:2147483647;padding:28px;background:#fff;color:#1e293b;border:1px solid #e2e8f0;border-radius:20px;box-shadow:0 24px 80px #0f172a29;font:14px/1.65 \"Microsoft YaHei\",\"PingFang SC\",system-ui,sans-serif;text-align:left;letter-spacing:0;color-scheme:light; }\n        #course-helper-license-guide::backdrop { background:#0f172a66;overflow:hidden;overscroll-behavior:contain;touch-action:none; }\n        #course-helper-license-guide * { box-sizing:border-box; }\n        #course-helper-license-guide .guide-eyebrow { margin:0 32px 6px 0;color:#64748b;font-size:12px;font-weight:500; }\n        #course-helper-license-guide h3 { margin:0 0 6px;color:#0f172a;font-size:28px;font-weight:700;line-height:1.3;letter-spacing:-.5px; }\n        #course-helper-license-guide p { margin:0;color:#64748b;font-size:12px;line-height:1.8; }\n        #course-helper-license-guide .guide-benefits { display:flex;flex-wrap:wrap;gap:4px 12px;margin:16px 0 22px;padding-bottom:18px;border-bottom:1px solid #eef2f6;color:#64748b;font-size:11px; }\n        #course-helper-license-guide form { margin:0; }\n        #course-helper-license-guide label { display:block;color:#1e293b;font-size:13px;font-weight:600; }\n        #course-helper-license-guide input { display:block;width:100%;min-width:0;height:48px;margin:8px 0 6px;padding:0 12px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;color:#1e293b;font:14px/1.5 \"Microsoft YaHei\",\"PingFang SC\",system-ui,sans-serif; }\n        #course-helper-license-guide input::placeholder { color:#94a3b8;font-size:12px; }\n        #course-helper-license-guide input:focus { border-color:#315fee;background:#fff; }\n        #course-helper-license-guide .guide-hint { margin:0 0 16px;color:#64748b;font-size:11px; }\n        #course-helper-license-guide .guide-service-hint { margin:0 0 10px;color:#64748b;font-size:11px; }\n        #course-helper-license-guide button { appearance:none;font:inherit;cursor:pointer; }\n        #course-helper-license-guide .guide-payment-links { display:flex;gap:10px;margin:0 0 12px;padding:0; }\n        #course-helper-license-guide .guide-payment-links a { display:flex;align-items:center;justify-content:center;flex:1;min-width:0;min-height:46px;padding:10px 6px;border:1px solid #c9d8ff;border-radius:10px;color:#2452d2;background:#eef3ff;text-align:center;text-decoration:none;font-size:14px;font-weight:700;white-space:nowrap; }\n        #course-helper-license-guide .guide-payment-links a:hover { border-color:#315fee;background:#e2ebff; }\n        #course-helper-license-guide [data-license-verify] { display:block;width:100%;min-height:48px;padding:10px 14px;border:1px solid #2759db;border-radius:10px;background:#2759db;color:#fff;font-size:14px;font-weight:700; }\n        #course-helper-license-guide [data-license-verify]:hover { background:#1f49bc; }\n        #course-helper-license-guide [data-license-later] { display:block;width:100%;margin:12px auto 0;padding:6px 8px;border:0;background:transparent;color:#64748b;font-size:12px; }\n        #course-helper-license-guide [data-license-later]:hover { color:#1e293b; }\n        #course-helper-license-guide [data-license-close] { position:absolute;right:16px;top:16px;width:30px;height:30px;padding:0;border:0;border-radius:8px;background:transparent;color:#64748b;font:22px/30px system-ui,sans-serif; }\n        #course-helper-license-guide [data-license-close]:hover { background:#f1f5f9; }\n        #course-helper-license-guide button:focus-visible, #course-helper-license-guide input:focus-visible, #course-helper-license-guide a:focus-visible { outline:2px solid #315fee;outline-offset:3px; }\n        #course-helper-license-guide [data-license-feedback] { margin-top:12px;padding:9px 11px;border:1px solid #fde4c4;border-radius:8px;background:#fff8eb;color:#975d17;font-size:12px;line-height:1.65;overflow-wrap:anywhere; }\n        #course-helper-license-guide [data-license-feedback]:empty { display:none; }\n        #course-helper-license-guide button:disabled, #course-helper-license-guide input:disabled { opacity:.55;cursor:wait; }\n        @media(max-width:400px) { #course-helper-license-guide { padding:24px 20px; } }\n      </style>\n      <button type=\"button\" data-license-close aria-label=\"关闭 Token 弹窗\">×</button>\n      <div class=\"guide-eyebrow\">课程助手</div>\n      <h3>Token</h3>\n      <p>验证 Token，即可使用查题服务。</p>\n      <div class=\"guide-benefits\"><span>验证使用权限</span><span>查询剩余次数</span><span>记录购买次数</span></div>\n      <form>\n        <label>你的 Token<input type=\"password\" data-license-entry autofocus autocomplete=\"off\" spellcheck=\"false\" placeholder=\"请粘贴完整的 Token\" aria-label=\"请输入 Token\" aria-describedby=\"course-helper-license-hint\"></label>\n        <p class=\"guide-hint\" id=\"course-helper-license-hint\">验证后保存在本机浏览器，无需每次输入。</p>\n        <p class=\"guide-service-hint\">购买后回来验证 Token，充值后点击“刷新余额”。</p>\n        <nav class=\"guide-payment-links\" aria-label=\"Token 服务\"><a data-token-service=\"new\" href=\"https://api.axetk.icu/payment-test/portal/#new\" target=\"_blank\" rel=\"noopener noreferrer\">获取 Token</a><a data-token-service=\"topup\" href=\"https://api.axetk.icu/payment-test/portal/#topup\" target=\"_blank\" rel=\"noopener noreferrer\" title=\"自动填入当前 Token，付款前请核对\">Token 充值</a></nav>\n        <button type=\"submit\" data-license-verify>验证 Token</button>\n        <button type=\"button\" data-license-later>稍后再说，继续浏览</button>\n      </form>\n      <div data-license-feedback role=\"status\" aria-live=\"polite\"></div>","billingMarkup":"<div>授权状态：<strong data-license-state>未授权</strong></div><div>剩余次数：<strong data-license-remaining>—</strong></div><div data-license-note style=\"font-size:11px;color:#a36020\"></div><div>Token：<span data-license-mask>未设置</span></div><div><button type=\"button\" data-balance>刷新余额</button></div><div data-billing-status style=\"white-space:pre-wrap;overflow-wrap:anywhere\">等待进入考试。</div><details class=\"helper-advanced\" data-exam-retry hidden><summary>重试与说明</summary><div><button type=\"button\" data-retry>原请求重试</button><button type=\"button\" data-new>新建收费请求</button></div><small>一道有效答案扣1次。答案不足时暂停，不自动重试。重试缓存丢失可能再次收费；新请求可能重复购买。</small></details><details class=\"helper-advanced\" data-general-details><summary>查询记录与详情</summary><div><button type=\"button\" data-receipt-refresh>核对账务 / 刷新记录</button><button type=\"button\" data-receipt-more hidden>更早记录</button></div><small data-receipt-note></small><div data-receipt-list></div><div data-billing-detail style=\"white-space:pre-wrap;overflow-wrap:anywhere\"></div><div><span>v5.5.56</span></div></details>","inlineMarkup":"<label>Token<input type=\"password\" data-license-inline-entry autocomplete=\"off\" spellcheck=\"false\" placeholder=\"请粘贴完整的 Token\" aria-label=\"面板Token\"></label><div><button type=\"submit\" data-license-save>保存</button></div>"};
  const hostOK = host => /(^|\.)jumingedu\.com$/i.test(host);
  function pageKind(href) {
    const url = new URL(href);
    if (!hostOK(url.hostname)) return '';
    if (/^\/(?:MedicalIndex|MedicalIndexdqpd)\/videoPlay\/?$/i.test(url.pathname)) return 'video';
    if (/^\/(?:MedicalIndex|MedicalIndexdqpd)\/medicalAssess\/?$/i.test(url.pathname)) return 'exam';
    return '';
  }
  if (!hostOK(w.location.hostname) || w.top !== w.self) return null;
  w.__courseHelperJuming?.destroy();

  const stateKey = 'course-helper.juming.flow.v1';
  const shared = createSharedLicenseStore(validLicenseFormat);
  const transportName = typeof billingFetch === 'function' ? 'gm_xmlhttpRequest' : 'native_fetch';
  const nativeRequestFetch = w.fetch.bind(w);
  const requestFetch = billingFetch || nativeRequestFetch;
  const client = w.isSecureContext && w.crypto?.randomUUID
    ? createBillingClient(tokenBalanceTransport(
      requestFetch, billingFetch ? nativeRequestFetch : null), () => w.crypto.randomUUID()) : null;
  const text = element => String(element?.textContent || '').replace(/\s+/g, ' ').trim();
  const normalize = value => String(value || '').normalize('NFKC').replace(/\s+/g, '').toLowerCase();
  const usable = element => {
    if (!(element instanceof w.HTMLElement) || !element.isConnected || element.matches(':disabled,[aria-disabled="true"],[inert]')) return false;
    const style = w.getComputedStyle(element);
    return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) !== 0 && !element.hidden;
  };
  const visibleInTree = element => {
    if (!usable(element)) return false;
    for (let node = element.parentElement; node; node = node.parentElement) {
      const style = w.getComputedStyle(node);
      if (node.hidden || node.matches('[inert],[aria-hidden="true"]') || style.display === 'none' ||
          style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
    }
    return true;
  };
  const click = element => {
    if (!usable(element)) return false;
    element.scrollIntoView({ block: 'center' });
    try { element.click(); return true; } catch { return false; }
  };

  let saved = null;
  try {
    const raw = w.sessionStorage.getItem(stateKey);
    if (raw && raw.length < 2000) saved = JSON.parse(raw);
  } catch { /* Session state is optional. */ }
  let enabled = saved?.version === 1 && saved.enabled === true;
  let waitingQr = saved?.version === 1 && saved.waitingQr === true;
  let alive = true, panel = null, statusEl = null, billingPanel = null, tokenGuide = null;
  let observer = null, timer = null, scheduled = null, submitTimer = null, currentKind = '';
  let examHref = '';
  let navigationAt = 0, lastSignAt = 0, queryBusy = false, currentJob = null, currentScope = '';
  let studyReminderRecovery = null, lastRunningPauseAt = 0;
  let backgroundTitle = null, localRtc = null, rtcRetryAt = 0, rtcFailures = 0;
  let backgroundResumeTimer = null, backgroundResumePending = null, backgroundRetryAt = 0;
  let backgroundRetryDelay = 1000, backgroundTransitionAt = 0;
  let userActivityTimer = null, lifecycleSnapshot = null, pageAway = false, frozen = false, userIntentEpoch = 0;
  let verifiedKey = '', remaining = null, message = '', messageTone = 'normal';
  let tokenGeneration = 0, tokenRefreshBusy = false, tokenRefreshPending = false;
  let examPaused = false, submitted = false, autoArmed = false, autoUsed = false, stableBatch = '', stableSince = 0;
  let pendingSubmitHints = null, pendingSubmitKey = '';
  let submitFailureRetries = 0;
  let pendingExamRetry = null, retryFillTask = null, handledFailureDialog = null, retryScope = '', retryAttempts = 0;
  let returnFocus = null, scrollState = null;
  const clickedSigns = new WeakSet(), clickedAssess = new WeakSet();
  const handledSubmitFailureNotices = new WeakSet(), MAX_SUBMIT_FAILURE_RETRIES = 2;
  const userActivityBurstTimers = new Set();
  const learnedSelections = new Map(), MAX_EXAM_RETRY_ATTEMPTS = 10;

  const stored = shared?.read();
  if (stored) {
    verifiedKey = stored.licenseKey;
    remaining = stored.remaining;
    tokenRefreshPending = !!client;
  }

  function save() {
    try { w.sessionStorage.setItem(stateKey, JSON.stringify({ version: 1, enabled, waitingQr, at: Date.now() })); }
    catch { /* The adapter remains usable without persistence. */ }
  }

  function readCourses() {
    return [...d.querySelectorAll('.directoryList .item')].map((element, index) => {
      const status = text(element.querySelector('.status'));
      const match = status.match(/^已学\s*(\d+(?:\.\d+)?)\s*%$/);
      return {
        index,
        element,
        title: text(element.querySelector('.title')) || `课程 ${index + 1}`,
        status,
        progress: match ? Math.min(100, Number(match[1])) : null,
        current: element.matches('.active,.current,.is-active,[aria-current="true"]') ||
          !!element.querySelector('.active,.current,.is-active,[aria-current="true"]')
      };
    });
  }

  function optionText(question, input, index) {
    const labelled = [...(input.labels || [])].find(label => question.contains(label));
    const container = labelled || input.closest('label,.el-radio,.el-checkbox') || input.parentElement;
    let value = text(container);
    const prefix = value.match(/^\s*([A-H])\s*[、.．:：)）]\s*/i);
    if (prefix) value = value.slice(prefix[0].length).trim();
    return { label: prefix?.[1]?.toUpperCase() || String.fromCharCode(65 + index), value };
  }

  function parseQuestions() {
    const rows = [...d.querySelectorAll('.itemTopic')];
    if (!rows.length) return { hints: [], controls: [], error: '' };
    const list = [], controls = [];
    for (const row of rows) {
      let title = text(row.querySelector('.title,.stem'));
      title = title.replace(/^\s*\d+\s*[、.．)）]?\s*/, '')
        .replace(/[（(](?:单选题|多选题|判断题)[）)]|【判断题】/g, '').trim();
      const inputs = [...row.querySelectorAll('input[type="radio"],input[type="checkbox"]')];
      if (!title || inputs.length < 2 || inputs.some(input => input.type !== inputs[0].type)) {
        return { hints: [], controls: [], error: '题目结构不完整' };
      }
      const option = [], labels = new Set();
      for (const [index, input] of inputs.entries()) {
        const parsed = optionText(row, input, index);
        if (!parsed.value || !/^[A-H]$/.test(parsed.label) || labels.has(parsed.label)) {
          return { hints: [], controls: [], error: '选项结构不完整或标签重复' };
        }
        labels.add(parsed.label);
        option.push({ [parsed.label]: parsed.value });
      }
      list.push({ title, type: inputs[0].type === 'checkbox' ? '1' : '0', option });
      controls.push(inputs);
    }
    const hints = parseHints({ data: { list } });
    return hints ? { hints, controls, error: '' } : { hints: [], controls: [], error: '题目信息超出接口限制' };
  }

  function frontendQuestions() {
    for (const element of d.querySelectorAll('.box,.testBox,.topicBox,.topicList,.itemTopic')) {
      let component = element.__vue__;
      for (let depth = 0; component && depth < 8; depth++, component = component.$parent) {
        const questions = component.ProblemList || component.$data?.ProblemList;
        if (Array.isArray(questions)) return questions;
      }
    }
    return null;
  }

  function frontendQuestionKey(question) {
    const originalType = String(question?.questionType ?? '');
    const type = originalType === '1' ? '1' : originalType === '0' || originalType === '2' ? '0' : '';
    const title = typeof question?.title === 'string' ? question.title : '';
    const options = originalType === '2' ? ['对', '错'] :
      [...'abcdefgh'].flatMap(label => typeof question?.[label] === 'string' ? [question[label]] : []);
    if (!type || !title.trim() || options.length < 2) return null;
    return JSON.stringify([type, normalize(title), options.map(normalize).sort()]);
  }

  function hintKey(question) {
    if (!question || !Array.isArray(question.option) || question.option.length < 2) return null;
    const options = question.option.map(option => Object.values(option)[0]);
    if (options.some(value => typeof value !== 'string' || !value.trim())) return null;
    return JSON.stringify([String(question.type), normalize(question.title), options.map(normalize).sort()]);
  }

  function frontendAnswerLabels(question, hint) {
    const raw = typeof question?.answer === 'string' ? question.answer.trim().toUpperCase() : '';
    let labels = String(question?.questionType) === '2' ? (raw === '1' ? ['A'] : raw === '0' ? ['B'] : []) :
      raw.split(/[,，;；\s]+/).filter(Boolean);
    if (labels.length === 1 && /^[A-H]{2,}$/.test(labels[0])) labels = [...labels[0]];
    const valid = new Set(hint.option.map(option => Object.keys(option)[0].toUpperCase()));
    if (!labels.length || new Set(labels).size !== labels.length || labels.some(label => !valid.has(label)) ||
        (hint.type !== '1' && labels.length !== 1)) return null;
    return labels;
  }

  function readFrontendAnswers(parsed, indices) {
    const current = parseQuestions(), questions = frontendQuestions();
    if (!Array.isArray(indices) || !indices.length || !questions ||
        JSON.stringify(current.hints) !== JSON.stringify(parsed.hints)) return null;
    const byKey = new Map();
    for (const question of questions) {
      const key = frontendQuestionKey(question);
      if (key) byKey.set(key, byKey.has(key) ? null : question);
    }
    const result = [];
    for (const index of indices) {
      if (!Number.isInteger(index) || index < 0 || index >= parsed.hints.length) return null;
      const hint = parsed.hints[index], question = byKey.get(hintKey(hint));
      const answerLabels = question && frontendAnswerLabels(question, hint);
      if (!answerLabels) return null;
      result.push({ index, answerLabels });
    }
    return result;
  }

  function setChecked(input, wanted) {
    if (!input.isConnected || input.matches(':disabled') || input.checked === wanted) return input.checked === wanted;
    const target = input.closest('label,.el-radio,.el-checkbox') || input;
    try { target.click(); } catch { return false; }
    return input.checked === wanted;
  }

  async function fillExam(result, parsed) {
    const answers = new Map();
    for (const answer of result.questions) {
      const key = JSON.stringify([String(answer.type), normalize(answer.title)]);
      answers.set(key, answers.has(key) ? null : answer);
    }
    const localKeys = parsed.hints.map(question => JSON.stringify([String(question.type), normalize(question.title)]));
    const plannedSelections = new Map();
    for (const [index, question] of parsed.hints.entries()) {
      const key = localKeys[index], answer = answers.get(key);
      if (!answer || localKeys.indexOf(key) !== localKeys.lastIndexOf(key)) continue;
      const labels = question.option.map(option => Object.keys(option)[0].toUpperCase());
      const values = question.option.map(option => normalize(Object.values(option)[0]));
      let selected = Array.isArray(answer.answer_labels)
        ? answer.answer_labels.map(label => labels.indexOf(String(label).toUpperCase())) : [];
      if (!selected.length || selected.some(position => position < 0)) {
        selected = (answer.answer_values || []).map(value => {
          const normalized = normalize(value);
          return values.indexOf(normalized) === values.lastIndexOf(normalized) ? values.indexOf(normalized) : -1;
        });
      }
      if (!selected.length || selected.some(position => position < 0) || new Set(selected).size !== selected.length ||
          (question.type !== '1' && selected.length !== 1)) continue;
      const inputs = parsed.controls[index];
      if (!inputs?.every(input => input.isConnected)) continue;
      plannedSelections.set(index, selected);
      for (const [position, input] of inputs.entries()) {
        const wanted = selected.includes(position);
        if (question.type !== '1' && !wanted) continue;
        setChecked(input, wanted);
      }
    }
    await new Promise(resolve => w.setTimeout(resolve, 100));
    const settled = parseQuestions();
    if (JSON.stringify(settled.hints) !== JSON.stringify(parsed.hints)) return 0;
    let filled = 0;
    for (const [index, selected] of plannedSelections) {
      const inputs = settled.controls[index];
      if (inputs?.every((input, position) => input.isConnected && input.checked === selected.includes(position))) filled++;
    }
    return filled;
  }

  async function digest(value) {
    const bytes = await w.crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
    return [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  }

  async function examIdentity(parsed, licenseKey = verifiedKey) {
    if (!w.crypto?.subtle || !parsed.hints.length) return null;
    const courseHash = await digest(JSON.stringify([w.location.origin, w.location.pathname, parsed.hints]));
    const owner = await digest(licenseKey);
    const context = { memberId: 'juming-bank', coursesId: `juming-${courseHash}`, sourcePlatform: 'juming',
      questionHints: parsed.hints, readFrontendAnswers: indices => readFrontendAnswers(parsed, indices) };
    const scope = await digest(JSON.stringify([owner, context.coursesId, context.questionHints]));
    return { owner, scope, context };
  }

  function errorMessage(error) {
    const messages = {
      QUESTION_BANK_MISS: '题库暂未覆盖本场题目，本次未扣费。', INVALID_LICENSE: 'Token 无效，本次未扣费。',
      LICENSE_DISABLED: 'Token 已停用，本次未扣费。', INSUFFICIENT_BALANCE: '余额不足，本次未扣费。',
      NO_VALID_QUESTIONS: '没有取得可用答案，本次未扣费。', PAYLOAD_TOO_LARGE: '题目数据过大，本次未扣费。',
      CLIENT_BUSY: '已有请求正在处理。', RATE_LIMITED: '请求过于频繁，请稍后再试。',
      IDEMPOTENCY_KEY_EXPIRED: '原请求已超过恢复期限，没有新建收费请求。', RETRY_CONFIRM_REQUIRED: '需要确认后才能重试原请求。'
    };
    return messages[error?.message] || '请求结果无法确认，请只使用“原请求重试”。';
  }

  const diagnosticRecords = [];
  const diagnosticExport = createDiagnosticExporter(w,
    () => alive && !pageAway && d.visibilityState !== 'hidden' && pageKind(w.location.href),
    () => ({ filename: 'course-helper-juming-' + Date.now() + '.json', data: diagnostic() }));

  function safeLabel(value) {
    return diagnosticText(value).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 80);
  }

  function diagnostic() {
    const parsed = parseQuestions();
    return {
      version: jumingHelperView.version, scriptVersion: SCRIPT_VERSION,
      media: diagnosticMedia(currentVideo()), records: diagnosticRecords.map(row => ({ ...row })),
      exportedAt: new Date().toISOString(),
      platform: 'jumingedu',
      runtime: { origin: w.location.origin, transport: transportName },
      page: pageKind(w.location.href),
      state: { enabled, waitingQr, examPaused, submitted, queryBusy, retryAttempts, submitFailureRetries,
        retryPending: !!pendingExamRetry || !!retryFillTask },
      billing: { tokenBound: !!verifiedKey, remaining, hasCurrentRequest: !!currentJob, requestScopeBound: !!currentScope },
      questions: { count: parsed.hints.length, types: parsed.hints.map(item => item.type), error: safeLabel(parsed.error) },
      courses: readCourses().map(course => ({ index: course.index, title: safeLabel(course.title),
        status: safeLabel(course.status), progress: course.progress, current: course.current })),
      status: safeLabel(message)
    };
  }

  function say(value, tone = 'normal') {
    if (message !== value) recordDiagnosticStatus(diagnosticRecords, value);
    message = value;
    messageTone = tone;
    if (statusEl) {
      statusEl.textContent = value;
      statusEl.dataset.action = pageKind(w.location.href) === 'exam'
        ? (examPaused ? '点击恢复考试自动化' : '点击暂停考试自动化')
        : (enabled ? '点击暂停' : '点击启动');
      statusEl.style.background = tone === 'warning' ? '#b26a16' : tone === 'success' ? '#238636' : '#1677ff';
      if (examPaused || (!enabled && pageKind(w.location.href) === 'video')) statusEl.style.background = '#666';
    }
    const detail = billingPanel?.querySelector('[data-billing-detail]');
    if (detail) detail.textContent = value;
    const billingStatus = billingPanel?.querySelector('[data-billing-status]');
    if (billingStatus) billingStatus.textContent = value;
  }

  function renderToken() {
    if (!billingPanel) return;
    const busy = queryBusy || tokenRefreshBusy || tokenRefreshPending;
    billingPanel.querySelector('[data-license-state]').textContent = verifiedKey ? '正常' : '未授权';
    billingPanel.querySelector('[data-license-remaining]').textContent = remaining ?? '—';
    billingPanel.querySelector('[data-license-mask]').textContent = verifiedKey
      ? `${verifiedKey.slice(0, 4)}-****-****-${verifiedKey.slice(-4)}` : '未设置';
    billingPanel.querySelector('[data-license-note]').textContent = verifiedKey && remaining === 0 ? '授权次数不足，请充值。' : '';
    const inline = billingPanel.querySelector('[data-license-inline]');
    if (inline) {
      inline.hidden = !!verifiedKey;
      if (verifiedKey) inline.querySelector('input').value = '';
    }
    for (const control of billingPanel.querySelectorAll('button,input')) control.disabled = busy;
    const retry = billingPanel.querySelector('[data-retry]');
    if (retry) retry.disabled = busy || !verifiedKey || !client;
    const balance = billingPanel.querySelector('[data-balance]');
    if (balance) balance.disabled = busy || !verifiedKey || !client;
    const change = panel?.querySelector('[data-dock-license-change]');
    if (change) change.disabled = busy;
  }

  function bindingCurrent(key) {
    if (verifiedKey !== key) return false;
    const current = shared?.read();
    return current === undefined || current?.licenseKey === key;
  }

  function resetExamForBindingChange() {
    if (submitTimer !== null) { w.clearTimeout(submitTimer); submitTimer = null; }
    pendingSubmitHints = null; pendingSubmitKey = ''; pendingExamRetry = null; retryFillTask = null; handledFailureDialog = null;
    learnedSelections.clear(); retryScope = ''; retryAttempts = 0; submitFailureRetries = 0;
    currentJob = null; currentScope = ''; submitted = false;
    autoArmed = false; autoUsed = false; stableBatch = '';
    if (pageKind(w.location.href) === 'exam') examPaused = true;
  }

  function syncSharedBinding() {
    if (!shared) return true;
    const binding = shared.read();
    if (binding === undefined) return true;
    const nextKey = binding?.licenseKey || '';
    if (nextKey === verifiedKey) {
      if (binding && remaining !== binding.remaining && !queryBusy && !tokenRefreshBusy) {
        remaining = binding.remaining;
        renderToken();
      }
      return true;
    }
    tokenGeneration++;
    tokenRefreshPending = false;
    verifiedKey = nextKey;
    remaining = binding?.remaining ?? null;
    resetExamForBindingChange();
    renderToken();
    say(binding ? '检测到共享 Token 已更新；考试自动化已暂停，请核对后点击恢复。' :
      '共享 Token 已清除；考试自动化已暂停，请重新验证。', 'warning');
    return false;
  }

  async function refreshBoundToken(key, announce = false) {
    if (!client || !key || queryBusy || tokenRefreshBusy) { tokenRefreshPending = false; return false; }
    const generation = ++tokenGeneration;
    tokenRefreshPending = false;
    tokenRefreshBusy = true;
    renderToken();
    if (announce) say('正在刷新 Token 余额…');
    try {
      const data = await client.balance(key);
      if (!alive || generation !== tokenGeneration || !bindingCurrent(key)) return false;
      remaining = data.remaining;
      shared?.save(key, remaining, Date.now(), 'balance');
      if (announce) say(`余额已刷新，剩余 ${remaining} 次。`, 'success');
      return true;
    } catch (error) {
      if (generation !== tokenGeneration || !bindingCurrent(key)) return false;
      if (['INVALID_LICENSE', 'LICENSE_DISABLED'].includes(error.message)) {
        shared?.clear(key);
        verifiedKey = ''; remaining = null;
        resetExamForBindingChange();
      }
      say(tokenVerificationMessages(error.message), 'warning');
      return false;
    } finally {
      tokenRefreshBusy = false;
      renderToken();
      if (alive) tick();
    }
  }

  async function verifyToken(candidate) {
    if (!client || queryBusy || tokenRefreshBusy || tokenRefreshPending) return;
    const key = String(candidate || '').trim();
    const feedback = tokenGuide?.querySelector('[data-license-feedback]');
    if (!validLicenseFormat(key)) {
      if (feedback) feedback.textContent = '请输入有效的题库 Token。';
      else say('Token 格式不正确。', 'warning');
      return;
    }
    const sharedKeyAtStart = shared?.read()?.licenseKey || '';
    const generation = ++tokenGeneration;
    queryBusy = true; renderToken(); say('正在验证 Token…');
    if (feedback) feedback.textContent = '正在验证 Token…';
    try {
      const data = await client.balance(key);
      if (!alive || generation !== tokenGeneration) return;
      const sharedNow = shared?.read();
      if (sharedNow?.licenseKey && sharedNow.licenseKey !== sharedKeyAtStart && sharedNow.licenseKey !== key) {
        syncSharedBinding();
        if (feedback) feedback.textContent = '其他页面已更换 Token；本次验证结果未覆盖当前绑定。';
        return;
      }
      const changed = !!verifiedKey && verifiedKey !== key;
      const wasPaused = examPaused;
      if (changed) { resetExamForBindingChange(); examPaused = wasPaused; }
      verifiedKey = key; remaining = data.remaining;
      shared?.save(key, remaining, Date.now(), 'bind');
      for (const input of [tokenGuide?.querySelector('[data-license-entry]'), billingPanel?.querySelector('[data-license-inline-entry]')]) {
        if (input) input.value = '';
      }
      autoArmed = pageKind(w.location.href) === 'exam'; autoUsed = false; stableBatch = '';
      if (tokenGuide?.open) tokenGuide.close();
      say(`Token 已验证，剩余 ${remaining} 次；题目稳定后自动查题。`, 'success');
    } catch (error) {
      if (generation !== tokenGeneration) return;
      if (['INVALID_LICENSE', 'LICENSE_DISABLED'].includes(error.message)) shared?.clear(key);
      if (feedback) feedback.textContent = tokenVerificationMessages(error.message);
      else say(tokenVerificationMessages(error.message), 'warning');
    } finally { queryBusy = false; renderToken(); }
  }

  function allAnswered(parsed) {
    return parsed.controls.length === parsed.hints.length && parsed.controls.every((inputs, index) =>
      parsed.hints[index].type === '1' ? inputs.some(input => input.checked) : inputs.filter(input => input.checked).length === 1);
  }

  function scheduleSubmit(expectedHints, expectedKey = pendingSubmitKey || verifiedKey, delay = 3000) {
    if (examPaused || submitted || tokenGuide?.open || submitTimer !== null || w.location.href !== examHref) return;
    pendingSubmitKey = expectedKey;
    submitTimer = w.setTimeout(() => {
      submitTimer = null;
      if (!alive || pageAway || frozen || examPaused || submitted || tokenGuide?.open || w.location.href !== examHref) return;
      if (!bindingCurrent(expectedKey)) {
        syncSharedBinding();
        pendingSubmitHints = null; pendingSubmitKey = ''; examPaused = true;
        say('Token 已变化，旧答案未提交；请核对后点击恢复。', 'warning');
        return;
      }
      const current = parseQuestions();
      if (JSON.stringify(current.hints) !== JSON.stringify(expectedHints) || !allAnswered(current)) {
        say('答案未完整填入，已停止自动交卷，请手动核对。', 'warning');
        return;
      }
      const button = d.querySelector('.submitBtn .btns');
      if (!button || !click(button)) {
        say('未找到可用的提交按钮，答案已保留，请手动提交。', 'warning');
        return;
      }
      submitted = true;
      pendingSubmitHints = null; pendingSubmitKey = '';
      say('答案已完整填入并提交，等待平台返回考核结果。', 'success');
    }, delay);
  }

  function onExamAnswerChange(event) {
    const input = event.target;
    if (pageKind(w.location.href) !== 'exam' || !(input instanceof w.HTMLInputElement) ||
        !input.matches('.itemTopic input[type="radio"],.itemTopic input[type="checkbox"]') ||
        !pendingSubmitHints || submitted) return;
    if (submitTimer !== null) { w.clearTimeout(submitTimer); submitTimer = null; }
    w.setTimeout(() => {
      if (!alive || examPaused || submitted || !pendingSubmitHints || pageKind(w.location.href) !== 'exam') return;
      const parsed = parseQuestions();
      if (JSON.stringify(parsed.hints) === JSON.stringify(pendingSubmitHints) && allAnswered(parsed)) {
        scheduleSubmit(pendingSubmitHints, pendingSubmitKey || verifiedKey);
      }
    }, 0);
  }

  function handleBusySubmitFailure() {
    if (!submitted || pageKind(w.location.href) !== 'exam' || tokenGuide?.open) return false;
    const notice = [...d.querySelectorAll('.el-message--error,[role="alert"]')].find(candidate =>
      visibleInTree(candidate) && !panel?.contains(candidate) && !tokenGuide?.contains(candidate) &&
      /^系统繁忙[，,]\s*请稍后再试[。.!！]?$/.test(text(candidate)));
    if (!notice || handledSubmitFailureNotices.has(notice)) return false;
    handledSubmitFailureNotices.add(notice);
    submitted = false;
    const parsed = parseQuestions();
    const expectedKey = currentJob?.licenseKey || verifiedKey;
    if (!bindingCurrent(expectedKey) || parsed.error || !parsed.hints.length || !allAnswered(parsed)) {
      pendingSubmitHints = null; pendingSubmitKey = ''; examPaused = true;
      say('平台提交失败，当前试卷已变化；已停止自动重试，请手动核对。', 'warning');
      return true;
    }
    pendingSubmitHints = parsed.hints; pendingSubmitKey = expectedKey;
    if (examPaused) {
      say('平台提交繁忙，答案已保留；点击恢复后重试。', 'warning');
      return true;
    }
    if (submitFailureRetries >= MAX_SUBMIT_FAILURE_RETRIES) {
      examPaused = true;
      say(`平台连续 ${MAX_SUBMIT_FAILURE_RETRIES + 1} 次提交繁忙，答案已保留；请稍后点击恢复。`, 'warning');
      return true;
    }
    submitFailureRetries++;
    const delay = 3000 * 2 ** (submitFailureRetries - 1);
    scheduleSubmit(parsed.hints, expectedKey, delay);
    say(`平台提交繁忙，将在 ${delay / 1000} 秒后自动重试（${submitFailureRetries}/${MAX_SUBMIT_FAILURE_RETRIES}）；不会重新查题或扣费。`, 'warning');
    return true;
  }

  function visibleFailureDialog() {
    return [...d.querySelectorAll('.el-dialog')].find(dialog => visibleInTree(dialog) &&
      [...dialog.querySelectorAll('.el-dialog__header')].some(header => text(header).includes('考核未通过'))) || null;
  }

  function buildExamRetryPlan(dialog) {
    const parsed = parseQuestions();
    if (parsed.error || !parsed.hints.length || parsed.controls.length !== parsed.hints.length) {
      return { error: parsed.error || '未读取到完整题目，已停止自动重答。' };
    }
    const fingerprint = JSON.stringify(parsed.hints);
    const outcomes = new Map();
    const resultBoxes = [...d.querySelectorAll('.sheetBox.success,.sheetBox.error')].filter(box =>
      visibleInTree(box) && (!box.closest('.el-dialog') || box.closest('.el-dialog') === dialog));
    for (const box of resultBoxes) {
      const number = Number(text(box).match(/\d+/)?.[0]);
      if (!Number.isInteger(number) || number < 1 || number > parsed.hints.length || outcomes.has(number - 1)) {
        return { error: '考核结果题号无法可靠对应，已停止自动重答。' };
      }
      outcomes.set(number - 1, box.classList.contains('success') ? 'success' : 'error');
    }
    if (outcomes.size !== parsed.hints.length) return { error: '考核结果不完整，已停止自动重答。' };

    const previous = retryScope === fingerprint ? learnedSelections : new Map();
    const records = new Map(), targets = [];
    for (const [index, question] of parsed.hints.entries()) {
      const inputs = parsed.controls[index];
      const selected = inputs.map((input, position) => input.checked ? position : -1).filter(position => position >= 0);
      if (!selected.length) return { error: `第 ${index + 1} 题未保留已选答案，已停止自动重答。` };
      const old = previous.get(index);
      const record = { tried: new Set(old?.tried || []), correct: old?.correct ? [...old.correct] : null };
      for (const position of selected) record.tried.add(position);
      if (outcomes.get(index) === 'success') {
        record.correct = [...selected];
        targets.push([...selected]);
      } else {
        record.correct = null;
        if (question.type === '1' || selected.length !== 1) {
          return { error: `第 ${index + 1} 题为多选或结构异常，已停止自动重答。` };
        }
        const next = inputs.findIndex((_input, position) => !record.tried.has(position));
        if (next < 0) return { error: `第 ${index + 1} 题没有未尝试选项，已停止自动重答。` };
        targets.push([next]);
      }
      records.set(index, record);
    }
    return { fingerprint, records, targets };
  }

  async function applyExamRetryPlan(plan) {
    const href = w.location.href, generation = tokenGeneration, licenseKey = verifiedKey;
    const parsed = parseQuestions();
    if (parsed.error || JSON.stringify(parsed.hints) !== plan.fingerprint) return false;
    for (const [index, inputs] of parsed.controls.entries()) {
      const wanted = new Set(plan.targets[index]);
      if (parsed.hints[index].type === '1') {
        for (const [position, input] of inputs.entries()) setChecked(input, wanted.has(position));
      } else {
        const target = inputs[plan.targets[index][0]];
        if (!target) return false;
        setChecked(target, true);
      }
    }
    await new Promise(resolve => w.setTimeout(resolve, 100));
    if (!alive || examPaused || pageKind(w.location.href) !== 'exam' || w.location.href !== href ||
        tokenGeneration !== generation || verifiedKey !== licenseKey) return null;
    const settled = parseQuestions();
    if (settled.error || JSON.stringify(settled.hints) !== plan.fingerprint) return false;
    for (const [index, inputs] of settled.controls.entries()) {
      const wanted = new Set(plan.targets[index]);
      if (!inputs.every((input, position) => input.isConnected && input.checked === wanted.has(position))) return false;
    }
    submitted = false;
    pendingSubmitHints = settled.hints;
    scheduleSubmit(settled.hints, currentJob?.licenseKey || verifiedKey);
    return true;
  }

  function handleFailedExamResult() {
    if (retryFillTask) return true;
    if (pendingExamRetry) {
      const dialogOpen = pendingExamRetry.dialog.isConnected && visibleFailureDialog() === pendingExamRetry.dialog;
      if (dialogOpen) {
        if (Date.now() - pendingExamRetry.at >= 5000) {
          pendingExamRetry = null; examPaused = true;
          say('“重新答题”弹窗未关闭，已停止自动重答，请手动处理。', 'warning');
        }
        return true;
      }
      handledFailureDialog = null;
      if (!pendingExamRetry.closedAt) pendingExamRetry.closedAt = Date.now();
      const parsed = parseQuestions();
      const ready = !parsed.error && JSON.stringify(parsed.hints) === pendingExamRetry.plan.fingerprint &&
        parsed.controls.flat().every(input => input.isConnected && !input.matches(':disabled'));
      if (!ready) pendingExamRetry.readyAt = 0;
      else if (!pendingExamRetry.readyAt) pendingExamRetry.readyAt = Date.now();
      if (!ready || Date.now() - pendingExamRetry.readyAt < 1000) {
        if (Date.now() - pendingExamRetry.closedAt >= 10000) {
          pendingExamRetry = null; examPaused = true;
          say('重答题目加载超时，已停止自动重答，请手动核对。', 'warning');
        } else say('“重新答题”弹窗已关闭，正在等待题目重新加载…', 'warning');
        return true;
      }
      const plan = pendingExamRetry.plan;
      pendingExamRetry = null;
      const task = {};
      retryFillTask = task;
      void applyExamRetryPlan(plan).then(applied => {
        if (retryFillTask !== task || applied === null) return;
        if (!applied) {
          examPaused = true;
          say('重答页面与原题不一致，已停止自动重答，请手动核对。', 'warning');
        } else say(`正在进行第 ${retryAttempts} 次自动重答；复用本场结果，不新增题库请求。`, 'success');
      }).catch(() => {
        if (retryFillTask !== task) return;
        examPaused = true;
        say('重答答案未能稳定写入，已停止自动重答，请手动核对。', 'warning');
      }).finally(() => {
        if (retryFillTask !== task) return;
        retryFillTask = null;
        scheduleTick();
      });
      return true;
    }

    const dialog = visibleFailureDialog();
    if (!dialog) { handledFailureDialog = null; return false; }
    if (!submitted || examPaused || queryBusy || tokenGuide?.open || handledFailureDialog === dialog) return true;
    submitFailureRetries = 0;
    handledFailureDialog = dialog;
    const plan = buildExamRetryPlan(dialog);
    if (plan.error) {
      examPaused = true;
      say(plan.error, 'warning');
      return true;
    }
    if (retryScope !== plan.fingerprint) {
      retryScope = plan.fingerprint;
      retryAttempts = 0;
      learnedSelections.clear();
    }
    if (retryAttempts >= MAX_EXAM_RETRY_ATTEMPTS) {
      examPaused = true;
      say(`自动重答已达到 ${MAX_EXAM_RETRY_ATTEMPTS} 次上限，请手动核对。`, 'warning');
      return true;
    }
    const button = [...dialog.querySelectorAll('button,.el-button,[role="button"]')].find(candidate =>
      text(candidate) === '重新答题' && usable(candidate));
    if (!button || !click(button)) {
      examPaused = true;
      say('未找到可用的“重新答题”按钮，已停止自动重答。', 'warning');
      return true;
    }
    learnedSelections.clear();
    for (const [index, record] of plan.records) learnedSelections.set(index, record);
    retryAttempts++;
    pendingExamRetry = { dialog, plan, at: Date.now() };
    say(`考核未通过，已读取对错结果并进入第 ${retryAttempts} 次重答。`, 'warning');
    return true;
  }

  async function queryExam(retry = false, automatic = false) {
    if (!client || queryBusy || tokenRefreshBusy || tokenRefreshPending || !verifiedKey ||
        pageKind(w.location.href) !== 'exam' || !syncSharedBinding()) return;
    if (automatic && examPaused) return;
    const licenseKey = verifiedKey, href = w.location.href;
    const active = () => alive && !pageAway && !frozen && href === examHref && w.location.href === href;
    const parsed = parseQuestions();
    if (!parsed.hints.length) { say(parsed.error || '尚未读取到题目。', 'warning'); return; }
    autoUsed = true;
    queryBusy = true; renderToken(); say(retry ? '正在核对原请求…' : '正在查询题库…');
    let identity, job = null;
    try {
      identity = await examIdentity(parsed, licenseKey);
      if (!identity) throw new Error('NO_VALID_QUESTIONS');
      if (!active() || (automatic && examPaused)) return;
      if (!bindingCurrent(licenseKey)) { syncSharedBinding(); return; }
      const old = journal.find(identity.scope);
      if (!retry && old && ['processing', 'uncertain', 'success'].includes(old.state)) {
        say(old.state === 'success' ? '本场已有成功查询记录，为避免重复扣费，本页不会再次购买。' :
          '本场存在未确认请求，请使用“原请求重试”。', 'warning');
        if (old.state !== 'success' && Date.now() - old.at < 30000) {
          currentJob = { requestId: old.requestId, licenseKey, context: identity.context, result: null, attempted: true };
          currentScope = identity.scope;
        }
        return;
      }
      if (retry && (!currentJob || currentJob.licenseKey !== licenseKey || currentScope !== identity.scope)) {
        throw new Error('IDEMPOTENCY_KEY_EXPIRED');
      }
      job = retry ? currentJob : client.makeJob(identity.context, licenseKey);
      const reused = retry && !!job.result;
      if (!reused && !journal.begin({ scope: identity.scope, owner: identity.owner, requestId: job.requestId,
        title: '举名考核', count: parsed.hints.length }, old)) {
        say(trackingWarning, 'warning');
        return;
      }
      currentJob = job;
      currentScope = identity.scope;
      const result = await client.query(job, retry);
      journal.put({ scope: identity.scope, owner: identity.owner, requestId: job.requestId,
        state: 'success', title: '举名考核', count: result.questionCount, cost: result.charged || result.originalCharged });
      if (!bindingCurrent(licenseKey)) {
        syncSharedBinding();
        say('旧 Token 的查询结果已记录，但未填题、未提交，也未覆盖当前 Token。', 'warning');
        return;
      }
      if (shouldUpdateBalance(result, reused)) {
        remaining = result.remaining;
        shared?.save(licenseKey, remaining, Date.now(), 'balance');
      }
      if (!active()) return;
      const current = parseQuestions();
      const fillable = JSON.stringify(current.hints) === JSON.stringify(parsed.hints);
      const filled = fillable ? await fillExam(result, current) : 0;
      if (!active() || !bindingCurrent(licenseKey)) return;
      const settled = parseQuestions();
      const complete = fillable && JSON.stringify(settled.hints) === JSON.stringify(parsed.hints) &&
        filled === result.questionCount && filled === settled.hints.length && allAnswered(settled);
      say(`返回 ${result.questionCount} 题，填入 ${filled} 题，本次扣 ${reused ? 0 : result.charged} 次。` +
        (complete ? ' 答案完整，3 秒后自动提交。' : ' 答案不完整，已停止自动交卷。'), complete ? 'success' : 'warning');
      if (complete) {
        submitFailureRetries = 0;
        pendingSubmitHints = settled.hints; pendingSubmitKey = licenseKey; scheduleSubmit(settled.hints, licenseKey);
      }
    } catch (error) {
      if (identity && job && !job.result) {
        const certain = ['QUESTION_BANK_MISS', 'INVALID_LICENSE', 'LICENSE_DISABLED', 'INSUFFICIENT_BALANCE',
          'NO_VALID_QUESTIONS', 'PAYLOAD_TOO_LARGE', 'RATE_LIMITED', 'IDEMPOTENCY_KEY_EXPIRED'].includes(error.message);
        journal.put({ scope: identity.scope, owner: identity.owner, requestId: job.requestId,
          state: certain ? 'failed' : 'uncertain', title: '举名考核', count: parsed.hints.length, cost: certain ? 0 : null });
      }
      if (!bindingCurrent(licenseKey)) {
        syncSharedBinding();
        say('旧 Token 的请求已结束，未影响当前 Token。', 'warning');
        return;
      }
      if (['INVALID_LICENSE', 'LICENSE_DISABLED'].includes(error.message)) {
        shared?.clear(licenseKey); tokenGeneration++; verifiedKey = ''; remaining = null;
        resetExamForBindingChange();
      }
      say(errorMessage(error), 'warning');
    } finally { queryBusy = false; renderToken(); }
  }

  function currentVideo() {
    return [...d.querySelectorAll('video')].find(video => video.isConnected && !video.ended) || d.querySelector('video');
  }

  function backgroundTransitionActive() {
    return d.visibilityState === 'hidden' ||
      (backgroundTransitionAt > 0 && Date.now() - backgroundTransitionAt <= 3000);
  }

  function lifecyclePlaybackMatches(video = currentVideo()) {
    const snapshot = lifecycleSnapshot;
    return !!(alive && enabled && !pageAway && !frozen && backgroundTransitionActive() &&
      pageKind(w.location.href) === 'video' && video?.isConnected && !video.ended &&
      snapshot?.video === video && snapshot.href === w.location.href && snapshot.userIntentEpoch === userIntentEpoch);
  }

  function clearBackgroundResume() {
    if (backgroundResumeTimer !== null) w.clearTimeout(backgroundResumeTimer);
    backgroundResumeTimer = null;
    if (backgroundResumePending) w.clearTimeout(backgroundResumePending.timeout);
    backgroundResumePending = null;
    backgroundRetryAt = 0;
    backgroundRetryDelay = 1000;
  }

  function scheduleBackgroundResume(video, delay = 0) {
    if (!lifecyclePlaybackMatches(video) || !video.paused || backgroundResumePending || backgroundResumeTimer !== null) return;
    const wait = Math.max(delay, backgroundRetryAt - Date.now(), 0);
    backgroundResumeTimer = w.setTimeout(() => {
      backgroundResumeTimer = null;
      attemptBackgroundResume(video);
    }, wait);
  }

  function attemptBackgroundResume(video) {
    if (!lifecyclePlaybackMatches(video) || !video.paused || backgroundResumePending) return;
    if (Date.now() < backgroundRetryAt) { scheduleBackgroundResume(video); return; }
    if (studyReminderRecovery || studyReminder()) {
      scheduleTick();
      scheduleBackgroundResume(video, 750);
      return;
    }
    const attempt = { video, userIntentEpoch, href: w.location.href, timeout: null };
    backgroundResumePending = attempt;
    const valid = () => backgroundResumePending === attempt && lifecyclePlaybackMatches(video);
    const finish = success => {
      if (backgroundResumePending !== attempt) return;
      w.clearTimeout(attempt.timeout);
      backgroundResumePending = null;
      if (!lifecyclePlaybackMatches(video)) return;
      if (success && !video.paused) {
        backgroundRetryAt = 0; backgroundRetryDelay = 1000;
        syncBackgroundKeepalive();
        say('举名课程正在后台静音播放。', 'success');
        return;
      }
      const retryIn = backgroundRetryDelay;
      backgroundRetryAt = Date.now() + retryIn;
      backgroundRetryDelay = Math.min(15000, backgroundRetryDelay * 2);
      syncBackgroundKeepalive();
      say(`后台播放恢复未成功，助手将在 ${Math.ceil(retryIn / 1000)} 秒后重试。`, 'warning');
      scheduleBackgroundResume(video);
    };
    const settle = success => {
      const staleStop = !alive || !enabled || pageAway || frozen ||
        w.location.href !== attempt.href || pageKind(w.location.href) !== 'video' || currentVideo() !== video;
      if (backgroundResumePending !== attempt || !valid()) {
        if (backgroundResumePending === attempt) {
          w.clearTimeout(attempt.timeout);
          backgroundResumePending = null;
        }
        if (staleStop && !video.paused && !video.ended) {
          try { video.pause(); } catch { /* A stale play result must not override a later manual stop. */ }
        }
        return;
      }
      finish(success);
    };
    attempt.timeout = w.setTimeout(() => finish(false), 5000);
    try {
      video.muted = true; video.volume = 0;
      Promise.resolve(video.play()).then(() => settle(valid() && !video.paused), () => settle(false));
    } catch { finish(false); }
  }

  function backgroundPlaybackActive() {
    const video = currentVideo();
    return alive && enabled && !pageAway && !frozen && d.visibilityState === 'hidden' &&
      pageKind(w.location.href) === 'video' && video?.isConnected && !video.ended &&
      (!video.paused || lifecyclePlaybackMatches(video));
  }

  function stopLocalRtc() {
    const rtc = localRtc;
    localRtc = null;
    if (!rtc) return;
    w.clearTimeout(rtc.timeout);
    for (const resource of [...rtc.channels, ...rtc.peers]) {
      try { resource.close(); } catch { /* Already closed. */ }
    }
  }

  function stopBackgroundKeepalive() {
    const title = backgroundTitle;
    backgroundTitle = null;
    if (title) {
      w.clearInterval(title.timer);
      if (d.title === title.owned) d.title = title.base;
    }
    stopLocalRtc();
    rtcRetryAt = rtcFailures = 0;
  }

  function startLocalRtc() {
    if (localRtc || Date.now() < rtcRetryAt || typeof w.RTCPeerConnection !== 'function') return;
    const rtc = { peers: [], channels: [], pending: [[], []], chains: [Promise.resolve(), Promise.resolve()],
      started: Date.now(), disconnectedAt: null, opened: false, timeout: null };
    localRtc = rtc;
    const valid = () => localRtc === rtc && backgroundPlaybackActive();
    const fail = () => {
      if (localRtc !== rtc) return;
      stopLocalRtc();
      rtcFailures++;
      rtcRetryAt = Date.now() + Math.min(30000, 2000 * 2 ** Math.min(4, rtcFailures - 1));
    };
    rtc.fail = fail;
    function addCandidate(target, candidate) {
      if (!candidate || !valid()) return;
      const peer = rtc.peers[target];
      if (!peer.remoteDescription) {
        if (rtc.pending[target].length < 32) rtc.pending[target].push(candidate);
        return;
      }
      rtc.chains[target] = rtc.chains[target].then(() => {
        if (valid()) return peer.addIceCandidate(candidate);
      }).catch(fail);
    }
    function checkOpen() {
      if (!valid() || rtc.opened || rtc.channels.length !== 2 || rtc.channels.some(channel => channel.readyState !== 'open')) return;
      if (Date.now() - rtc.started > 12000) { fail(); return; }
      rtc.opened = true;
      w.clearTimeout(rtc.timeout);
      rtcRetryAt = rtcFailures = 0;
    }
    function bindChannel(channel) {
      rtc.channels.push(channel);
      channel.onopen = checkOpen;
      channel.onerror = channel.onclose = fail;
      checkOpen();
    }
    try {
      // Same-tab peers only. No media, external ICE servers or application payloads.
      const a = new w.RTCPeerConnection({ iceServers: [] });
      rtc.peers.push(a);
      const b = new w.RTCPeerConnection({ iceServers: [] });
      rtc.peers.push(b);
      a.onicecandidate = event => addCandidate(1, event.candidate);
      b.onicecandidate = event => addCandidate(0, event.candidate);
      b.ondatachannel = event => {
        if (valid()) bindChannel(event.channel);
        else event.channel.close();
      };
      bindChannel(a.createDataChannel('juming-local-playback'));
      for (const peer of rtc.peers) peer.onconnectionstatechange = () => {
        if (!valid()) return;
        if (['failed', 'closed'].includes(peer.connectionState)) { fail(); return; }
        rtc.disconnectedAt = rtc.peers.some(item => item.connectionState === 'disconnected') ?
          (rtc.disconnectedAt ?? Date.now()) : null;
      };
      rtc.timeout = w.setTimeout(fail, 12000);
      void (async () => {
        const offer = await a.createOffer();
        if (!valid()) return;
        await a.setLocalDescription(offer);
        if (!valid()) return;
        await b.setRemoteDescription(a.localDescription);
        if (!valid()) return;
        for (const candidate of rtc.pending[1].splice(0)) addCandidate(1, candidate);
        const answer = await b.createAnswer();
        if (!valid()) return;
        await b.setLocalDescription(answer);
        if (!valid()) return;
        await a.setRemoteDescription(b.localDescription);
        if (!valid()) return;
        for (const candidate of rtc.pending[0].splice(0)) addCandidate(0, candidate);
      })().catch(fail);
    } catch { fail(); }
  }

  function syncBackgroundKeepalive() {
    if (!backgroundPlaybackActive()) { stopBackgroundKeepalive(); return; }
    if (!backgroundTitle) {
      const title = { base: d.title, owned: null, alternate: false, timer: null };
      backgroundTitle = title;
      title.timer = w.setInterval(() => {
        if (backgroundTitle !== title) return;
        if (!backgroundPlaybackActive()) { stopBackgroundKeepalive(); return; }
        if (d.title !== (title.owned ?? title.base)) title.base = d.title;
        title.owned = (title.alternate ? '后台播放' : '学习中') + (title.base ? ` · ${title.base}` : '');
        title.alternate = !title.alternate;
        d.title = title.owned;
      }, 1300);
    }
    if (localRtc?.disconnectedAt != null && Date.now() - localRtc.disconnectedAt >= 10000) localRtc.fail();
    startLocalRtc();
  }

  function clearUserActivity() {
    if (userActivityTimer !== null) w.clearTimeout(userActivityTimer);
    userActivityTimer = null;
    for (const timerId of userActivityBurstTimers) w.clearTimeout(timerId);
    userActivityBurstTimers.clear();
  }

  function scheduleUserActivity(delay = 5 * 60 * 1000 + Math.random() * 5 * 60 * 1000) {
    if (userActivityTimer !== null || !alive || !enabled || pageAway || frozen || pageKind(w.location.href) !== 'video') return;
    const href = w.location.href;
    userActivityTimer = w.setTimeout(() => {
      userActivityTimer = null;
      if (!alive || !enabled || pageAway || frozen || href !== w.location.href || pageKind(w.location.href) !== 'video') return;
      const rect = currentVideo()?.getBoundingClientRect();
      const area = rect?.width > 0 && rect?.height > 0 ? rect : {
        left: w.innerWidth * 0.2, top: w.innerHeight * 0.2,
        width: w.innerWidth * 0.6, height: w.innerHeight * 0.6
      };
      for (let i = 0; i < 3; i++) {
        const timerId = w.setTimeout(() => {
          userActivityBurstTimers.delete(timerId);
          if (!alive || !enabled || pageAway || frozen || href !== w.location.href || pageKind(w.location.href) !== 'video') return;
          d.dispatchEvent(new w.MouseEvent('mousemove', {
            view: w, bubbles: true, cancelable: true,
            clientX: area.left + Math.random() * area.width,
            clientY: area.top + Math.random() * area.height
          }));
        }, i * 200);
        userActivityBurstTimers.add(timerId);
      }
      scheduleUserActivity();
    }, delay);
  }

  function trySign() {
    const button = [...d.querySelectorAll('button.el-button--primary')].find(candidate =>
      text(candidate.querySelector('span')) === '点击签到' && usable(candidate));
    if (!button || clickedSigns.has(button) || Date.now() - lastSignAt < 5000) return false;
    if (!click(button)) return false;
    clickedSigns.add(button); lastSignAt = Date.now();
    say('已点击签到，等待平台确认。', 'success');
    return true;
  }

  function studyReminder() {
    const controls = 'button,a,input[type="button"],input[type="submit"],[role="button"],.el-button,[class*="btn"],[class*="Btn"],[onclick]';
    const boxes = '.el-message-box,.el-dialog,.study_diaog,.study-dialog,.modal,.popup,.dialog,[role="dialog"],[role="alertdialog"]';
    for (const button of d.querySelectorAll(controls)) {
      const caption = normalize(button.matches('input') ? button.value : text(button));
      if (caption !== '继续学习' || !usable(button) || panel?.contains(button) || tokenGuide?.contains(button) ||
          button.closest('[inert],[aria-disabled="true"]')) continue;
      let box = button.closest(boxes);
      if (!box) {
        for (let parent = button.parentElement; parent && parent !== d.body; parent = parent.parentElement) {
          const message = normalize(text(parent));
          if (message.length > 500) break;
          if (message.includes('花会沿路盛开') && message.includes('歇一歇') && message.includes('我们继续')) {
            box = parent; break;
          }
        }
      }
      if (!box || box === d.body || !usable(box) ||
          box.querySelector('input:not([type="button"]):not([type="submit"]):not([type="hidden"]),textarea,select,[contenteditable="true"],iframe')) continue;
      const message = normalize(text(box));
      if (message.length > 500 || !message.includes('花会沿路盛开') || !message.includes('歇一歇') ||
          !message.includes('我们继续') || /验证|扫码|人脸|登录|登陆|考试|答题|交卷|授权|支付|扣费|充值|协议|同意|签到|打卡|身份/.test(message)) continue;
      return { button, box };
    }
    return null;
  }

  function handleStudyReminder() {
    let reminder = studyReminder();
    const pendingBox = studyReminderRecovery?.box;
    if (pendingBox?.isConnected && usable(pendingBox)) reminder = studyReminderRecovery;
    if (reminder) {
      if (studyReminderRecovery?.button !== reminder.button) {
        const recentPause = lastRunningPauseAt > 0 && Date.now() - lastRunningPauseAt <= 5000;
        if (!enabled && !recentPause) return false;
        studyReminderRecovery = { button: reminder.button, box: reminder.box, at: Date.now(), attempted: false };
      }
      if (!studyReminderRecovery.attempted) {
        studyReminderRecovery.attempted = true;
        click(studyReminderRecovery.button);
      }
      const box = studyReminderRecovery.box;
      if (box.isConnected && usable(box)) {
        if (Date.now() - studyReminderRecovery.at >= 5000) {
          studyReminderRecovery = null; lastRunningPauseAt = 0;
          enabled = false; waitingQr = false; save();
          say('平台休息提醒未能关闭，请手动点击“继续学习”。', 'warning');
        } else say('正在确认平台休息提醒，关闭后继续播放…', 'warning');
        return true;
      }
    }
    if (studyReminderRecovery) {
      studyReminderRecovery = null; lastRunningPauseAt = 0;
      enabled = true; waitingQr = false; save();
      say('已确认平台休息提醒，正在继续播放。', 'success');
    }
    return false;
  }

  function startAssess() {
    if (!readCourses().some(course => course.current && course.status === '待考核')) return false;
    const button = [...d.querySelectorAll('[class*="Assess"],button,[role="button"],a')].find(candidate =>
      text(candidate) === '开始考核' && usable(candidate));
    if (!button || clickedAssess.has(button) || !click(button)) return false;
    clickedAssess.add(button); waitingQr = true; save();
    say('已进入考核，等待手机扫码；扫码完成后页面会继续。', 'warning');
    return true;
  }

  function advanceCourse() {
    if (Date.now() - navigationAt < 3000) return false;
    const courses = readCourses();
    const currentIndex = courses.findIndex(course => course.current);
    const ordered = currentIndex < 0 ? courses : [...courses.slice(currentIndex + 1), ...courses.slice(0, currentIndex)];
    const next = ordered.find(course => course.status === '待考核' ||
      (course.progress !== null && course.progress < 100));
    if (!next || !click(next.element)) return false;
    navigationAt = Date.now();
    say(next.status === '待考核' ? `正在进入考核：${next.title}` : `正在进入未完成课程：${next.title}`);
    return true;
  }

  function tickVideo() {
    if (handleStudyReminder()) return;
    const observedVideo = currentVideo();
    if (lifecyclePlaybackMatches(observedVideo) && observedVideo.paused) {
      scheduleBackgroundResume(observedVideo);
      return;
    }
    if (!enabled && observedVideo && !observedVideo.paused && !observedVideo.ended) {
      enabled = true; waitingQr = false; save();
    }
    if (!enabled) return;
    trySign();
    if (waitingQr) return;
    if (startAssess()) return;
    const currentCourse = readCourses().find(course => course.current);
    if (currentCourse?.status === '已考核') { advanceCourse(); return; }
    const video = currentVideo();
    if (!video || video.ended) { advanceCourse(); return; }
    try { video.muted = true; video.volume = 0; } catch { /* Some players expose a read-only volume. */ }
    if (video.paused) {
      const rejected = () => {
        if (!alive || video !== currentVideo() || !video.paused || video.ended) return;
        lifecycleSnapshot = null;
        enabled = false; waitingQr = false; save();
        clearBackgroundResume(); clearUserActivity(); stopBackgroundKeepalive();
        say('播放器拒绝自动播放，助手已同步暂停；请手动点击视频播放。', 'warning');
      };
      try { Promise.resolve(video.play()).catch(rejected); } catch { rejected(); }
    } else say('举名课程正在静音播放；完成后自动进入下一项。', 'success');
  }

  function rememberLifecycleVideo() {
    const video = currentVideo();
    if (enabled && video?.isConnected && !video.paused && !video.ended) {
      lifecycleSnapshot = { video, href: w.location.href, userIntentEpoch };
    }
  }

  function recoverLifecycleVideo() {
    if (!alive || pageAway || frozen || d.visibilityState !== 'visible') return;
    backgroundTransitionAt = 0;
    clearBackgroundResume();
    const snapshot = lifecycleSnapshot;
    lifecycleSnapshot = null;
    if (snapshot && snapshot.userIntentEpoch === userIntentEpoch && snapshot.href === w.location.href &&
        pageKind(w.location.href) === 'video' && snapshot.video === currentVideo() &&
        snapshot.video.isConnected && !snapshot.video.ended) {
      enabled = true; waitingQr = false; save();
    }
    tick();
  }

  function onTrustedVideoIntent(event) {
    if (event.isTrusted !== true || pageKind(w.location.href) !== 'video' ||
        panel?.contains(event.target) || tokenGuide?.contains(event.target)) return;
    if (event.type === 'keydown' && ![' ', 'k', 'MediaPlayPause', 'MediaStop'].includes(event.key)) return;
    userIntentEpoch++;
    backgroundTransitionAt = 0;
    clearBackgroundResume();
    lifecycleSnapshot = null;
  }

  function onBackgroundBlur(event) {
    if (event.isTrusted !== true || event.target !== w || !alive || !enabled || pageKind(w.location.href) !== 'video') return;
    backgroundTransitionAt = Date.now();
    rememberLifecycleVideo();
  }

  function onVisibilityChange() {
    if (d.visibilityState === 'hidden') {
      backgroundTransitionAt = Date.now();
      rememberLifecycleVideo();
      syncBackgroundKeepalive();
    } else {
      backgroundTransitionAt = 0;
      clearBackgroundResume();
      stopBackgroundKeepalive();
      syncSharedBinding();
      recoverLifecycleVideo();
    }
  }

  function onFreeze() {
    backgroundTransitionAt = Date.now();
    frozen = true;
    if (pageKind(w.location.href) === 'video') rememberLifecycleVideo();
    clearBackgroundResume(); clearUserActivity(); stopBackgroundKeepalive();
  }

  function onResume() {
    frozen = false;
    syncSharedBinding();
    scheduleUserActivity();
    recoverLifecycleVideo();
    if (d.visibilityState !== 'visible') tick();
  }

  function onPageHide() {
    backgroundTransitionAt = Date.now();
    rememberLifecycleVideo();
    pageAway = true;
    stopMonitoring();
    clearBackgroundResume(); clearUserActivity(); stopBackgroundKeepalive();
  }

  function onPageShow() {
    pageAway = false; frozen = false;
    startMonitoring();
    if (d.visibilityState === 'visible') backgroundTransitionAt = 0;
    syncSharedBinding();
    scheduleUserActivity();
    recoverLifecycleVideo();
    if (d.visibilityState !== 'visible') tick();
  }

  function onFocusOrOnline() {
    if (d.visibilityState === 'visible') backgroundTransitionAt = 0;
    syncSharedBinding();
    recoverLifecycleVideo();
    if (d.visibilityState !== 'visible') tick();
  }

  function restoreDialogState() {
    if (panel) panel.hidden = false;
    if (scrollState) {
      for (const [node, properties] of scrollState.styles) for (const [name, value, priority] of properties) {
        if (value) node.style.setProperty(name, value, priority); else node.style.removeProperty(name);
      }
      w.scrollTo(scrollState.x, scrollState.y); scrollState = null;
    }
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }

  function openGuide() {
    if (!tokenGuide || tokenGuide.open || queryBusy) return;
    tokenGuide.querySelector('[data-license-feedback]').textContent = '';
    returnFocus = d.activeElement;
    scrollState = { x: w.scrollX, y: w.scrollY, styles: [d.documentElement, d.body].map(node => [node,
      ['overflow-x', 'overflow-y'].map(name => [name, node.style.getPropertyValue(name), node.style.getPropertyPriority(name)])]) };
    for (const [node] of scrollState.styles) node.style.setProperty('overflow', 'hidden', 'important');
    panel.hidden = true; tokenGuide.showModal();
    tokenGuide.querySelector('[data-license-entry]').focus({ preventScroll: true });
  }

  function mountBilling(isExam) {
    billingPanel = d.createElement('div'); billingPanel.className = 'helper-billing';
    billingPanel.innerHTML = jumingHelperView.billingMarkup;
    const inline = d.createElement('form'); inline.setAttribute('data-license-inline', '');
    inline.innerHTML = jumingHelperView.inlineMarkup;
    billingPanel.querySelector('[data-license-note]').after(inline);
    billingPanel.querySelector('[data-exam-retry]').hidden = !isExam;
    billingPanel.querySelector('[data-retry]').textContent = '查询 / 原请求重试';
    billingPanel.querySelector('[data-new]').hidden = true;
    const receiptButton = billingPanel.querySelector('[data-receipt-refresh]');
    receiptButton.parentElement.hidden = true;
    billingPanel.querySelector('[data-receipt-note]').hidden = true;
    billingPanel.querySelector('[data-receipt-list]').hidden = true;
    billingPanel.querySelector('[data-billing-status]').textContent = '等待题目加载。';
    panel.querySelector('.helper-billing-slot').append(billingPanel);

    tokenGuide = d.createElement('dialog'); tokenGuide.id = 'course-helper-license-guide';
    tokenGuide.classList.add('notranslate'); tokenGuide.setAttribute('translate', 'no'); tokenGuide.setAttribute('aria-label', 'Token');
    tokenGuide.innerHTML = jumingHelperView.guideMarkup; d.body.append(tokenGuide);
    for (const event of ['click', 'change', 'input', 'keydown']) tokenGuide.addEventListener(event, e => e.stopPropagation());
    for (const form of [tokenGuide.querySelector('form'), inline]) {
      form.onsubmit = event => {
        event.preventDefault();
        if (event.isTrusted) void verifyToken(form.querySelector('input').value.trim() || verifiedKey);
      };
    }
    tokenGuide.querySelector('[data-license-close]').onclick = () => { if (!queryBusy) tokenGuide.close(); };
    tokenGuide.querySelector('[data-license-later]').onclick = () => { if (!queryBusy) tokenGuide.close(); };
    tokenGuide.addEventListener('cancel', event => { event.preventDefault(); if (!queryBusy) tokenGuide.close(); });
    tokenGuide.addEventListener('close', restoreDialogState);
    panel.querySelector('[data-dock-license-change]').onclick = openGuide;
    billingPanel.querySelector('[data-balance]').onclick = event => {
      if (event.isTrusted && syncSharedBinding()) void refreshBoundToken(verifiedKey, true);
    };
    billingPanel.querySelector('[data-retry]').onclick = event => {
      if (event.isTrusted && syncSharedBinding()) void queryExam(!!currentJob, false);
    };
    autoArmed = !!verifiedKey; autoUsed = false; stableBatch = ''; submitted = false; submitFailureRetries = 0;
    pendingSubmitHints = null; pendingSubmitKey = '';
    renderToken();
    if (!verifiedKey) w.setTimeout(() => alive && pageKind(w.location.href) && openGuide(), 0);
  }

  function renderPanel() {
    if (tokenGuide?.open) tokenGuide.close();
    tokenGuide?.remove(); tokenGuide = null; billingPanel = null; statusEl = null;
    panel?.remove(); panel = null;
    const kind = pageKind(w.location.href);
    if (!kind) return;
    panel = d.createElement('section'); panel.id = 'course-helper-dock';
    panel.setAttribute('translate', 'no'); panel.className = 'notranslate';
    panel.innerHTML = jumingHelperView.dockMarkup;
    diagnosticExport.mount(panel);
    const style = d.createElement('style'); style.textContent = jumingHelperView.dockStyle; panel.prepend(style);
    panel.querySelector('.helper-title').textContent = '举名学习助手';
    panel.style.minWidth = 'min(208px, calc(100vw - 24px))';
    d.body.append(panel);
    const body = panel.querySelector('.helper-body');
    const toggle = panel.querySelector('[data-dock-toggle]');
    toggle.onclick = () => {
      body.hidden = !body.hidden; toggle.textContent = body.hidden ? '展开' : '收起';
      toggle.setAttribute('aria-expanded', String(!body.hidden)); panel.toggleAttribute('data-collapsed', body.hidden);
      if (!body.hidden) toggle.removeAttribute('data-notice');
    };
    statusEl = d.createElement('button'); statusEl.type = 'button'; statusEl.className = 'helper-status';
    Object.assign(statusEl.style, kind === 'exam' ? jumingHelperView.examStatusStyle : jumingHelperView.courseStatusStyle);
    panel.querySelector('.helper-status-slot').append(statusEl);
    statusEl.onclick = () => {
      if (kind === 'exam') {
        examPaused = !examPaused;
        if (examPaused && submitTimer !== null) { w.clearTimeout(submitTimer); submitTimer = null; }
        if (!examPaused) {
          submitFailureRetries = 0;
          if (pendingSubmitHints) scheduleSubmit(pendingSubmitHints, pendingSubmitKey || verifiedKey);
          else if (!autoUsed) { autoArmed = !!verifiedKey; stableBatch = ''; }
        }
        say(examPaused ? '考试自动化已暂停，已保留当前答案。' : '考试自动化已恢复。', examPaused ? 'normal' : 'success');
      } else {
        const video = currentVideo();
        userIntentEpoch++; lifecycleSnapshot = null; backgroundTransitionAt = 0; clearBackgroundResume();
        studyReminderRecovery = null; lastRunningPauseAt = 0;
        enabled = !enabled; waitingQr = false; save();
        if (!enabled) {
          try { if (video && !video.paused && !video.ended) video.pause(); } catch { /* Keep the helper stopped. */ }
          clearUserActivity(); stopBackgroundKeepalive();
        } else {
          scheduleUserActivity();
        }
        say(enabled ? '已启动，正在检查视频、签到和课程状态。' : '已暂停。点击启动。', enabled ? 'success' : 'normal');
      }
      tick();
    };
    mountBilling(kind === 'exam');
    say(message || (kind === 'exam' ? '已识别举名考试页，题目稳定后自动查题并提交。' :
      (enabled ? '已恢复举名自动流程。' : '点击启动后开始静音播放、签到和顺序学习。')), messageTone);
  }

  function tick() {
    if (!alive || !d.body || !observer || pageAway || frozen) return;
    const kind = pageKind(w.location.href);
    if (!kind && !currentKind) return;
    const bindingUnchanged = kind && syncSharedBinding();
    const nextExam = kind === 'exam' ? w.location.href : '';
    if (kind !== currentKind || nextExam !== examHref) {
      const switchedExam = currentKind === 'exam' && kind === 'exam';
      observePage(kind);
      if (currentKind === 'exam') resetExamForBindingChange();
      if (currentKind === 'video') {
        lifecycleSnapshot = null;
        backgroundTransitionAt = 0;
        clearBackgroundResume(); clearUserActivity(); stopBackgroundKeepalive();
      }
      currentKind = kind; examHref = nextExam;
      waitingQr = false; studyReminderRecovery = null; lastRunningPauseAt = 0;
      pendingExamRetry = null; retryFillTask = null; handledFailureDialog = null;
      retryScope = ''; retryAttempts = 0; submitFailureRetries = 0; learnedSelections.clear();
      save(); renderPanel();
      if (switchedExam) say('考试页面已切换，已暂停旧任务，请核对后点击恢复。', 'warning');
      if (kind && tokenRefreshPending && verifiedKey) void refreshBoundToken(verifiedKey);
    }
    if (kind === 'video') {
      tickVideo();
      syncBackgroundKeepalive();
      if (enabled) scheduleUserActivity(); else clearUserActivity();
    } else if (kind === 'exam' && bindingUnchanged && !queryBusy) {
      if (handleBusySubmitFailure()) return;
      if (handleFailedExamResult()) return;
      const parsed = parseQuestions();
      if (parsed.error) say(parsed.error, 'warning');
      else if (parsed.hints.length) {
        const fingerprint = JSON.stringify(parsed.hints);
        if (fingerprint !== stableBatch) { stableBatch = fingerprint; stableSince = Date.now(); }
        else if (autoArmed && !autoUsed && !examPaused && !tokenGuide?.open && Date.now() - stableSince >= 600) {
          void queryExam(false, true);
        }
      }
    }
  }

  function scheduleTick() {
    if (!alive || pageAway || scheduled !== null) return;
    scheduled = w.setTimeout(() => { scheduled = null; tick(); }, 150);
  }

  function observePage(kind) {
    observer.disconnect();
    if (kind) observer.observe(d.body, { subtree: true, childList: true, attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'disabled', 'aria-disabled', 'checked'] });
  }

  function startMonitoring() {
    if (!alive || timer !== null) return;
    if (currentKind && d.body) observePage(currentKind);
    timer = w.setInterval(tick, 1000);
    tick();
  }

  function stopMonitoring() {
    if (timer !== null) w.clearInterval(timer);
    if (scheduled !== null) w.clearTimeout(scheduled);
    timer = scheduled = null;
    observer?.disconnect();
  }

  function onEnded(event) {
    if (enabled && pageKind(w.location.href) === 'video' && event.target instanceof w.HTMLMediaElement) {
      lifecycleSnapshot = null;
      clearBackgroundResume(); clearUserActivity(); stopBackgroundKeepalive();
      say('当前视频已结束，等待课程状态更新。'); scheduleTick();
    }
  }

  function onVideoState(event) {
    const video = event.target;
    if (!alive || pageKind(w.location.href) !== 'video' || !(video instanceof w.HTMLMediaElement) ||
        video !== currentVideo() || video.ended) return;
    const playing = event.type === 'play';
    if ((playing && video.paused) || (!playing && !video.paused)) return;
    if (!playing && enabled && (backgroundTransitionActive() || frozen || pageAway)) {
      if (lifecycleSnapshot?.video !== video || lifecycleSnapshot.href !== w.location.href ||
          lifecycleSnapshot.userIntentEpoch !== userIntentEpoch) {
        lifecycleSnapshot = { video, href: w.location.href, userIntentEpoch };
      }
      lastRunningPauseAt = Date.now();
      if (!frozen && !pageAway) {
        syncBackgroundKeepalive();
        scheduleBackgroundResume(video, 300);
        scheduleTick();
        say('检测到后台暂停，助手正在恢复播放。', 'warning');
      } else say('页面生命周期已暂停；恢复运行后将继续播放。', 'warning');
      return;
    }
    if (playing) {
      lastRunningPauseAt = 0;
      enabled = true; waitingQr = false; save();
      if (backgroundTransitionActive() && !frozen && !pageAway) {
        lifecycleSnapshot = { video, href: w.location.href, userIntentEpoch };
        backgroundRetryAt = 0; backgroundRetryDelay = 1000;
        say('举名课程正在后台静音播放。', 'success');
      } else {
        lifecycleSnapshot = null;
        clearBackgroundResume();
        say('举名课程正在静音播放；完成后自动进入下一项。', 'success');
      }
      scheduleUserActivity(); syncBackgroundKeepalive(); scheduleTick();
      return;
    }
    lifecycleSnapshot = null; backgroundTransitionAt = 0;
    if (enabled) lastRunningPauseAt = Date.now();
    enabled = false; waitingQr = false; save();
    clearBackgroundResume(); clearUserActivity(); stopBackgroundKeepalive();
    say('视频已暂停，助手已同步暂停。');
  }

  function boot() {
    if (!alive || !d.body) return;
    currentKind = '';
    observer = new w.MutationObserver(records => {
      if (records.every(record => panel?.contains(record.target))) return;
      scheduleTick();
    });
    d.addEventListener('play', onVideoState, true);
    d.addEventListener('pause', onVideoState, true);
    d.addEventListener('ended', onEnded, true);
    d.addEventListener('change', onExamAnswerChange, true);
    d.addEventListener('pointerdown', onTrustedVideoIntent, true);
    d.addEventListener('keydown', onTrustedVideoIntent, true);
    d.addEventListener('freeze', onFreeze);
    d.addEventListener('resume', onResume);
    w.addEventListener('pagehide', onPageHide);
    w.addEventListener('pageshow', onPageShow);
    w.addEventListener('focus', onFocusOrOnline);
    w.addEventListener('online', onFocusOrOnline);
    startMonitoring();
  }

  function destroy() {
    alive = false;
    studyReminderRecovery = null; lastRunningPauseAt = 0;
    lifecycleSnapshot = null; pageAway = true; frozen = false;
    pendingExamRetry = null; retryFillTask = null; handledFailureDialog = null; learnedSelections.clear();
    stopMonitoring();
    if (submitTimer !== null) w.clearTimeout(submitTimer);
    clearBackgroundResume(); clearUserActivity(); stopBackgroundKeepalive();
    d.removeEventListener('play', onVideoState, true);
    d.removeEventListener('pause', onVideoState, true);
    d.removeEventListener('ended', onEnded, true);
    d.removeEventListener('change', onExamAnswerChange, true);
    diagnosticExport.destroy();
    d.removeEventListener('pointerdown', onTrustedVideoIntent, true);
    d.removeEventListener('keydown', onTrustedVideoIntent, true);
    d.removeEventListener('visibilitychange', onVisibilityChange, true);
    w.removeEventListener('blur', onBackgroundBlur, true);
    d.removeEventListener('freeze', onFreeze);
    d.removeEventListener('resume', onResume);
    w.removeEventListener('pagehide', onPageHide);
    w.removeEventListener('pageshow', onPageShow);
    w.removeEventListener('focus', onFocusOrOnline);
    w.removeEventListener('online', onFocusOrOnline);
    d.removeEventListener('DOMContentLoaded', boot);
    if (tokenGuide?.open) tokenGuide.close();
    tokenGuide?.remove(); restoreDialogState();
    panel?.remove();
    if (w.__courseHelperJuming === api) delete w.__courseHelperJuming;
  }

  const api = {
    version: SCRIPT_VERSION, destroy,
    snapshot: () => {
      const parsed = parseQuestions();
      return { platform: 'jumingedu', page: pageKind(w.location.href), enabled, waitingQr, examPaused, submitted,
        retryAttempts, submitFailureRetries, retryPending: !!pendingExamRetry || !!retryFillTask,
        courses: readCourses().map(({ element, ...course }) => course), questionHints: parsed.hints, questionError: parsed.error };
    },
    parseQuestions: () => {
      const parsed = parseQuestions();
      return { hints: parsed.hints, error: parsed.error };
    },
    readCourses: () => readCourses().map(({ element, ...course }) => course), diagnostic,
    pageKind
  };
  w.__courseHelperJuming = api;
  d.addEventListener('visibilitychange', onVisibilityChange, true);
  w.addEventListener('blur', onBackgroundBlur, true);
  if (d.body) boot(); else d.addEventListener('DOMContentLoaded', boot, { once: true });
  return api;
}
// JUMING ADAPTER END

  const SCRIPT_VERSION = '5.5.56.1101';
  // BILLING CORE START — independent of DOM; transport and billing contract unchanged.
  function createBillingClient(fetcher, uuid, now = Date.now) {
    let busy = false;
    let cooldownUntil = 0;
    const endpoint = 'https://api.axetk.icu/payment-test';
    async function post(path, payload) {
      if (busy) throw new Error('CLIENT_BUSY');
      if (now() < cooldownUntil) throw new Error('RATE_LIMITED');
      const body = JSON.stringify(payload);
      if (new TextEncoder().encode(body).length > 16384) throw new Error('PAYLOAD_TOO_LARGE');
      busy = true;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 65000);
      try {
        const response = await fetcher(endpoint + path, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          credentials: 'omit', cache: 'no-store', redirect: 'error', body, signal: controller.signal
        });
        if (response.status === 429) {
          const header = response.headers.get('Retry-After');
          const seconds = /^\d+$/.test(header || '') ? Number(header) :
            Math.ceil((Date.parse(header) - now()) / 1000);
          cooldownUntil = now() + Math.max(60, Number.isFinite(seconds) ? seconds : 60) * 1000;
        }
        let data;
        try { data = await response.json(); }
        catch { throw new Error('RESULT_UNCERTAIN'); }
        if (!response.ok || data?.ok !== true) {
          const allowed = ['INVALID_REQUEST', 'INVALID_LICENSE', 'LICENSE_DISABLED', 'INSUFFICIENT_BALANCE',
            'RATE_LIMITED', 'IDEMPOTENCY_CONFLICT', 'IDEMPOTENCY_KEY_EXPIRED', 'REQUEST_IN_PROGRESS',
            'PREVIOUS_REQUEST_FAILED', 'UPSTREAM_TIMEOUT', 'UPSTREAM_NETWORK_ERROR', 'UPSTREAM_HTTP_ERROR',
            'UPSTREAM_NON_JSON', 'UPSTREAM_DATA_INVALID', 'NO_VALID_QUESTIONS', 'QUESTION_BANK_MISS', 'PAYLOAD_TOO_LARGE', 'REQUEST_TIMEOUT'];
          const error = new Error(allowed.includes(data?.code) ? data.code : 'RESULT_UNCERTAIN');
          if (data?.code === 'QUESTION_BANK_MISS' && Array.isArray(data.missingIndices) && data.missingIndices.length > 0 &&
              data.missingIndices.length <= 200 && data.missingIndices.every(i => Number.isInteger(i) && i >= 0 && i < 200) &&
              new Set(data.missingIndices).size === data.missingIndices.length) error.missingIndices = data.missingIndices;
          if (response.status === 409 && data?.ok === false && error.message === 'QUESTION_BANK_MISS' &&
              error.missingIndices?.length === 1 && error.missingIndices[0] === 0 && data.classroomMiss === true &&
              data.requestId === payload.requestId && data.charged === 0) error.classroomMiss = true;
          throw error;
        }
        return data;
      } finally { clearTimeout(timer); busy = false; }
    }
    function makeJob(context, licenseKey) {
      if (!licenseKey.trim()) throw new Error('INVALID_LICENSE');
      return { requestId: uuid(), licenseKey: licenseKey.trim(), context: { ...context }, result: null, attempted: false };
    }
    function validResult(data, requestId) {
      return data?.requestId === requestId && Number.isSafeInteger(data.remaining) && data.remaining >= 0 &&
        Number.isSafeInteger(data.questionCount) && data.questionCount > 0 && Array.isArray(data.questions) &&
        data.questions.length === data.questionCount &&
        (data.charged === data.questionCount || (data.charged === 0 && data.originalCharged === data.questionCount)) &&
        data.questions.every(q => typeof q.title === 'string' && q.title.trim() && typeof q.type === 'string' &&
          Array.isArray(q.answer_values) && q.answer_values.length > 0 && q.answer_values.every(v => typeof v === 'string' && v.trim()) &&
          Array.isArray(q.answer_labels) && q.answer_labels.every(v => typeof v === 'string'));
    }
    return {
      makeJob,
      async receipts(licenseKey, requestId = null, beforeId = null) {
        const payload = { licenseKey, limit: 20 };
        if (requestId) payload.requestId = requestId;
        if (beforeId) payload.beforeId = Number(beforeId);
        const data = await post('/api/license/receipts', payload);
        if (!validReceiptResponse(data)) throw new Error('RESULT_UNCERTAIN');
        return data;
      },
      async balance(licenseKey) {
        if (!licenseKey.trim()) throw new Error('INVALID_LICENSE');
        const data = await post('/api/license/balance', { licenseKey: licenseKey.trim() });
        if (!Number.isSafeInteger(data.remaining) || data.remaining < 0) throw new Error('RESULT_UNCERTAIN');
        return data;
      },
      async chargeClassroom(job, labels) {
        const { memberId, coursesId, questionHints, sourcePlatform } = job.context;
        if (job.attempted || job.result || memberId !== 'huayi-classroom' || sourcePlatform !== 'huayi_cme' ||
            questionHints.length !== 1) throw new Error('INVALID_REQUEST');
        job.attempted = true;
        const questions = collectionQuestions(job.context, [{ index: 0, answerLabels: labels }]);
        const data = await post('/api/query', {
          requestId: job.requestId, licenseKey: job.licenseKey, memberId, coursesId,
          operation: 'classroom-courseware', bankFirst: true, questions
        });
        if (data.requestId !== job.requestId || data.classroomCourseware !== true || data.questionCount !== 1 ||
            !Number.isSafeInteger(data.remaining) || data.remaining < 0 ||
            !(data.charged === 1 || (data.charged === 0 && data.originalCharged === 1)))
          throw new Error('RESULT_UNCERTAIN');
        job.coursewareQuestions = questions;
        job.result = data;
        return data;
      },
      async confirmClassroom(job, manualLabels) {
        const { memberId, coursesId } = job.context;
        const manual = manualLabels !== undefined;
        if (memberId !== 'huayi-classroom' || job.context.sourcePlatform !== 'huayi_cme' ||
            job.context.questionHints.length !== 1 || (manual ?
              (job.classroomMiss !== true || job.result || job.coursewareQuestions) :
              (!job.result?.classroomCourseware || !job.coursewareQuestions))) throw new Error('INVALID_REQUEST');
        const questions = manual ? collectionQuestions(job.context, [{ index: 0, answerLabels: manualLabels }]) :
          job.coursewareQuestions;
        const data = await post('/api/query', {
          requestId: job.requestId, licenseKey: job.licenseKey, memberId, coursesId,
          operation: manual ? 'classroom-confirmed' : 'classroom-courseware-confirmed', bankFirst: true, questions
        });
        if (data.requestId !== job.requestId || data.charged !== 0 ||
            !['received', 'already_known'].includes(data.classroomReview)) throw new Error('RESULT_UNCERTAIN');
        return data.classroomReview;
      },
      async query(job, retryConfirmed = false) {
        if (job.result) return job.result; // reuse received paid answers without another HTTP call
        if (job.attempted && !retryConfirmed) throw new Error('RETRY_CONFIRM_REQUIRED');
        if (busy) throw new Error('CLIENT_BUSY');
        if (now() < cooldownUntil) throw new Error('RATE_LIMITED');
        job.attempted = true;
        const { memberId, coursesId } = job.context;
        const payload = { requestId: job.requestId, licenseKey: job.licenseKey,
          memberId, coursesId, operation: 0, bankFirst: true };
        payload.questions = collectionQuestions(job.context, job.frontendAnswers);
        let data;
        try { data = await post('/api/query', payload); }
        catch (error) {
          if (error.classroomMiss && job.context.memberId === 'huayi-classroom') job.classroomMiss = true;
          if (error.message !== 'QUESTION_BANK_MISS' || job.frontendAnswers || !error.missingIndices ||
              typeof job.context.readFrontendAnswers !== 'function') throw error;
          const answers = job.context.readFrontendAnswers(error.missingIndices);
          if (!answers) throw new Error('NO_VALID_QUESTIONS');
          job.frontendAnswers = answers;
          payload.questions = collectionQuestions(job.context, answers);
          data = await post('/api/query', payload); // Same ID: one logical query, at most one debit.
        }
        if (!validResult(data, job.requestId)) throw new Error('RESULT_UNCERTAIN');
        job.result = data;
        return data;
      }
    };
  }
  function collectionQuestions(context, answers) {
    if (!Array.isArray(context?.questionHints) || !context.questionHints.length || context.questionHints.length > 200 ||
        typeof context.sourcePlatform !== 'string' || !/^[a-z][a-z0-9_]{0,31}$/.test(context.sourcePlatform)) throw new Error('NO_VALID_QUESTIONS');
    const platform = context.sourcePlatform === 'huayi' ? 'huayi_cme' : context.sourcePlatform === 'juming' ? 'jumingedu' : context.sourcePlatform;
    const byIndex = new Map();
    if (answers !== undefined && answers !== null) {
      if (!Array.isArray(answers) || !answers.length || answers.length > 200) throw new Error('NO_VALID_QUESTIONS');
      for (const item of answers) {
        if (!Number.isInteger(item?.index) || item.index < 0 || item.index >= context.questionHints.length || byIndex.has(item.index) ||
            !Array.isArray(item.answerLabels) || !item.answerLabels.length || item.answerLabels.length > 50 || new Set(item.answerLabels).size !== item.answerLabels.length) throw new Error('NO_VALID_QUESTIONS');
        byIndex.set(item.index, item.answerLabels);
      }
    }
    return context.questionHints.map((hint,index) => {
      if (!hint || typeof hint.title !== 'string' || !hint.title.trim() || typeof hint.type !== 'string' || !hint.type.trim() ||
          !Array.isArray(hint.option) || hint.option.length < 2) throw new Error('NO_VALID_QUESTIONS');
      const labels = new Set();
      const options = hint.option.map(option => {
        if (!option || typeof option !== 'object' || Array.isArray(option) || Object.keys(option).length !== 1) throw new Error('NO_VALID_QUESTIONS');
        const key = Object.keys(option)[0], label = key.toUpperCase(), text = option[key];
        if (!/^[A-Za-z]{1,8}$/.test(key) || labels.has(label) || typeof text !== 'string' || !text.trim()) throw new Error('NO_VALID_QUESTIONS');
        labels.add(label);return {label,text};
      });
      const record = {title:hint.title,type:hint.type,options,source_platform:platform};
      if (byIndex.has(index)) {
        const answer = byIndex.get(index);
        if (answer.some(label => typeof label !== 'string' || !/^[A-Z]{1,8}$/.test(label) || !labels.has(label))) throw new Error('NO_VALID_QUESTIONS');
        record.answer_labels = [...answer];
      }
      return record;
    });
  }
  function parseExamQuestionHints(document) {
    const list = document?.data?.list;
    if (!Array.isArray(list) || !list.length || list.length > 200) return null;
    const hints = [];
    for (const item of list) {
      const title = typeof item?.title === 'string' ? item.title.trim() : '';
      const type = ['string', 'number'].includes(typeof item?.type) ? String(item.type).trim() : '';
      if (!title || title.length > 4000 || !type || type.length > 32 || !Array.isArray(item.option) || item.option.length < 2 || item.option.length > 50) return null;
      const option = [], labels = new Set();
      for (const raw of item.option) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).length !== 1) return null;
        const label = Object.keys(raw)[0];
        const text = raw[label];
        if (!/^[A-Za-z]{1,8}$/.test(label) || labels.has(label.toUpperCase()) || typeof text !== 'string' || !text.trim() || text.length > 4000) return null;
        labels.add(label.toUpperCase()); option.push({ [label]: text });
      }
      // Explicit allowlist: no upstream answers/analysis or user fields enter billing context.
      hints.push({ title, type, option });
    }
    return hints;
  }
  function readFrontendAnswerLabels(rawQuestions, hints, indices) {
    if (!Array.isArray(rawQuestions) || !Array.isArray(indices) || !indices.length || indices.length > 200) return null;
    const result = [];
    for (const index of indices) {
      if (!Number.isInteger(index) || !hints[index] || typeof rawQuestions[index]?.analysis !== 'string') return null;
      const text = rawQuestions[index].analysis.trim();
      if (!text || text.length > 500) return null;
      const labels = [...new Set(text.toUpperCase().split(/[,，;；\s]+/).filter(Boolean))];
      const options = new Set(hints[index].option.flatMap(option => Object.keys(option).map(label => label.toUpperCase())));
      if (!labels.length || labels.length > 50 || labels.some(label => !/^[A-Z]{1,8}$/.test(label) || !options.has(label))) return null;
      result.push({ index, answerLabels: labels });
    }
    return result;
  }
  function enrichBillingContext(context, hints, rawQuestions) {
    if (!context || !hints) return null;
    const payload = { requestId: '0'.repeat(36), licenseKey: '0'.repeat(49),
      memberId: context.memberId, coursesId: context.coursesId, operation: 0, bankFirst: true,
      questions: collectionQuestions({...context, sourcePlatform:'henan_cme', questionHints:hints}) };
    // Missing or oversized question metadata must never fall back to platform credentials.
    if (new TextEncoder().encode(JSON.stringify(payload)).length > 16384) return null;
    return { ...context, sourcePlatform: 'henan_cme', questionHints: hints,
      readFrontendAnswers: indices => readFrontendAnswerLabels(rawQuestions, hints, indices) };
  }
  function parseBillingContext(body) {
    try {
      let data = null;
      if (typeof body === 'string') {
        try { data = JSON.parse(body); } catch { data = Object.fromEntries(new URLSearchParams(body)); }
      } else if (body instanceof URLSearchParams || body instanceof FormData) data = Object.fromEntries(body);
      const memberId = String(data?.memberId ?? '').trim();
      const coursesId = String(data?.coursesId ?? '').trim();
      if (!memberId || memberId.length > 200 || !coursesId || coursesId.length > 128 ||
          (data.operation !== 0 && data.operation !== '0')) return null;
      return { memberId, coursesId };
    } catch { return null; }
  }
  // BILLING CORE END
  // RECEIPT TRACKING START — only identifiers/safe summaries survive a same-tab reload.
  const receiptUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function validReceiptResponse(data) {
    const count = value => Number.isSafeInteger(value) && value >= 0;
    return data?.ok === true && count(data.remaining) && Number.isFinite(Date.parse(data.serverTime)) && Array.isArray(data.items) && data.items.length <= 20 &&
      (data.nextCursor === null || /^[1-9]\d{0,18}$/.test(data.nextCursor)) &&
      data.items.every(row => /^[1-9]\d{0,18}$/.test(row.entryId) && receiptUUID.test(row.requestId) &&
        typeof row.archived === 'boolean' && ['success', 'failed', 'processing', 'unknown'].includes(row.status) &&
        count(row.questionCount) && count(row.charged) && (row.remainingAfter === null || count(row.remainingAfter)) &&
        Number.isFinite(Date.parse(row.createdAt)) && (row.completedAt === null || Number.isFinite(Date.parse(row.completedAt))));
  }
  function safeCourseLabel(value) {
    return String(value || '本场考试').replace(/https?:\/\/\S+/gi, '[链接已隐藏]')
      .replace(/(?:[0-9A-F]{4}-){9}[0-9A-F]{4}/gi, '[Token已隐藏]').replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 60);
  }
  class QueryJournal {
    constructor(storage, now = Date.now) {
      this.storage = storage;
      this.now = now;
      this.key = 'course-helper.acceptance.requests.v1';
      this.memory = [];
      this.unavailable = this.memoryOnly = this.readDenied = false;
    }
    clean(items) {
      const now = this.now();
      return items.filter(row => row && /^[a-f0-9]{64}$/.test(row.scope) && /^[a-f0-9]{64}$/.test(row.owner) &&
        receiptUUID.test(row.requestId) && Number.isSafeInteger(row.at) && row.at <= now && now - row.at < 86400000 &&
        ['processing', 'uncertain', 'success', 'failed'].includes(row.state)).slice(0, 30).map(row => ({
          scope: row.scope, owner: row.owner, requestId: row.requestId, at: row.at, state: row.state,
          title: safeCourseLabel(row.title), count: Number.isSafeInteger(row.count) && row.count >= 0 ? row.count : 0,
          cost: Number.isSafeInteger(row.cost) && row.cost >= 0 ? row.cost : null
        }));
    }
    read() {
      if (!this.memoryOnly) {
        let raw;
        // A temporary read error is retryable. Only an unsaved outcome or corrupt
        // document should keep newer in-memory records authoritative across reads.
        try { raw = this.storage().getItem(this.key); this.readDenied = false; }
        catch { this.unavailable = this.readDenied = true; }
        if (!this.readDenied) {
          try {
            if (raw && raw.length > 40000) throw Error();
            const doc = raw ? JSON.parse(raw) : { version: 1, items: [] };
            if (doc?.version !== 1 || !Array.isArray(doc.items) || doc.items.length > 30) throw Error();
            this.memory = doc.items;
          } catch {
            this.unavailable = this.memoryOnly = true;
            try { this.storage().removeItem(this.key); } catch (_) {}
          }
        }
      }
      this.memory = this.clean(this.memory);
      return this.memory;
    }
    find(scope) { return this.read().find(row => row.scope === scope); }
    // Do not send a billable request until its ID survives a storage round trip.
    begin(row, previous) {
      const latest = this.find(row.scope);
      if (this.memoryOnly || this.readDenied || latest?.requestId !== previous?.requestId ||
          latest?.state !== previous?.state || latest?.at !== previous?.at) return false;
      // A same-ID replay must not erase an existing confirmed receipt or reset its age.
      if (latest && latest.requestId === row.requestId && latest.state !== 'failed') {
        return this.persist(this.memory);
      }
      const next = this.clean([{ ...row, state: 'processing', at: this.now() }]);
      return next.length === 1 && this.persist(this.merge(next[0]), true);
    }
    merge(row) {
      return [row, ...this.memory.filter(old => old.requestId !== row.requestId || old.owner !== row.owner)].slice(0, 30);
    }
    persist(items, preparing = false) {
      const encode = rows => JSON.stringify({ version: 1, items: rows });
      let storage, raw;
      try {
        storage = this.storage();
        raw = encode(items);
        storage.setItem(this.key, raw);
        if (storage.getItem(this.key) !== raw) throw Error();
        this.memory = items;
        this.unavailable = this.memoryOnly = this.readDenied = false;
        return true;
      } catch {
        this.unavailable = true;
        // A write can succeed even if verification fails. Undo only our unsent
        // entry, and only if nobody else has changed the snapshot since then.
        if (preparing && storage && raw) {
          try {
            if (storage.getItem(this.key) === raw) {
              if (this.memory.length) storage.setItem(this.key, encode(this.memory));
              else storage.removeItem(this.key);
            }
          } catch { /* Never overwrite a snapshot we cannot verify. */ }
        }
        return false;
      }
    }
    put(row) {
      const [record] = this.clean([{ ...row, at: this.now() }]);
      if (!record) return;
      this.read();
      // A completed request stays authoritative in memory if its final write fails.
      this.memory = this.merge(record);
      if (!this.persist(this.memory)) this.memoryOnly = true;
    }
  }
  // RECEIPT TRACKING END

  const queryJournal = new QueryJournal(() => window.sessionStorage);
  if (window.top !== window.self) return;
  const trackingWarning = '无法确认请求记录已保存，本次未发起查询。请检查浏览器存储并核对原请求后再试。';
  const shouldUpdateBalance = (result, reused) => !reused && result.charged > 0;
  // JUMING DISPATCH START
  if (/(^|\.)jumingedu\.com$/i.test(window.location.hostname)) {
    if (window.__courseHelperJuming?.version === SCRIPT_VERSION) return;
    startJumingAdapter(window, parseExamQuestionHints, createBillingClient, queryJournal, validLicenseFormat,
      tokenBalanceTransport, tokenVerificationMessages, privilegedBillingFetch);
    return;
  }
  // JUMING DISPATCH END
  // HUAYI DISPATCH START
  if (/(^|\.)91huayi\.com$/i.test(window.location.hostname)) {
    if (window.__courseHelperHuayi?.version === SCRIPT_VERSION) return;
    queryJournal.key = 'course-helper.huayi.requests.v1';
    startHuayiAdapter(window, parseExamQuestionHints, createBillingClient, queryJournal, validLicenseFormat, privilegedBillingFetch);
    return;
  }
  // HUAYI DISPATCH END
  if (window.location.origin !== 'https://yuancheng.henanyixue.com') return;
  const henanInstance = Symbol.for('course-helper.henan.instance');
  if (document[henanInstance]) return;
  Object.defineProperty(document, henanInstance, { value: SCRIPT_VERSION });
  const paidAnswerMemory = new Map();
  let receiptView = { key: null, rows: [], nextCursor: null, busy: false, nextReadAt: 0, message: '' };
  let latestSafeError = null;
  async function billingIdentity(candidate, license) {
    const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))))
      .map(byte => byte.toString(16).padStart(2, '0')).join('');
    const owner = await digest(license);
    const identity = [owner, candidate.context.memberId, candidate.context.coursesId, candidate.request?.route || location.hash];
    identity.push('bank-first'); // Separate the new mode from historical upstream-enabled requests.
    if (candidate.context.questionHints) identity.push(candidate.context.sourcePlatform, candidate.context.questionHints);
    const scope = await digest(JSON.stringify(identity));
    return { owner, scope, title: safeCourseLabel(typeof currentCourseTitle === 'string' ? currentCourseTitle : '本场考试') };
  }
  function rememberedAnswers(scope) {
    const saved = paidAnswerMemory.get(scope);
    if (!saved || Date.now() - saved.at > 1800000) { paidAnswerMemory.delete(scope); return null; }
    return saved;
  }
  function rememberPaidAnswers(scope, job) {
    paidAnswerMemory.delete(scope);
    paidAnswerMemory.set(scope, { at: Date.now(), requestId: job.requestId, result: job.result });
    while (paidAnswerMemory.size > 20) paidAnswerMemory.delete(paidAnswerMemory.keys().next().value);
  }
  function receiptOutcome(data, requestId) {
    const current = data.items.find(row => row.requestId === requestId && !row.archived);
    return current?.status || 'unknown'; // no row is NOT proof of no charge
  }
  function renderReceiptRows() {
    const list = billingPanel?.querySelector('[data-receipt-list]');
    if (!list) return;
    if (receiptView.key !== licenseState.key) {
      receiptView = { key: licenseState.key, rows: [], nextCursor: null, busy: false, nextReadAt: 0, message: '' };
      list.replaceChildren();
      billingPanel.querySelector('[data-billing-detail]').textContent = '';
      billingPanel.querySelector('[data-billing-status]').textContent = isExamPage() ? '等待本场查询。' : '等待进入考试。';
    }
    billingPanel.querySelector('[data-receipt-note]').textContent = receiptView.message || '服务端账务记录；核对不扣费。';
    billingPanel.querySelector('[data-receipt-more]').hidden = !receiptView.nextCursor;
    const fragment = document.createDocumentFragment();
    const labels = { success: '成功', failed: '失败（本次未扣费）', processing: '处理中 · 待确认', unknown: '结果待确认' };
    for (const row of receiptView.rows) {
      const item = document.createElement('div'); item.className = 'helper-receipt';
      const local = queryJournal.read().find(record => record.requestId === row.requestId);
      const title = document.createElement('strong'); title.textContent = local?.title || '其他页面的查询';
      const text = document.createElement('div');
      text.textContent = `${new Date(row.createdAt).toLocaleString('zh-CN', { hour12: false })} · ${labels[row.status]}${row.archived ? '（历史扣费）' : ''}\n返回 ${row.questionCount} 题 · 扣 ${row.charged} 次`;
      const id = document.createElement('small'); id.textContent = `请求编号：${row.requestId}`;
      item.append(title, text, id); fragment.append(item);
    }
    list.replaceChildren(fragment);
  }
  async function refreshReceipts(more = false) {
    if (receiptView.busy || billingBusy || licenseManager.busy) return;
    if (!checkLicenseStatus()) return;
    if (Date.now() < receiptView.nextReadAt) {
      receiptView.message = '记录刚刚读取过，请稍后再刷新。'; renderReceiptRows(); return;
    }
    const key = licenseState.key;
    receiptView.busy = true; receiptView.message = '正在读取服务端账务…'; renderReceiptRows();
    try {
      const data = await getBillingClient().receipts(key, null, more ? receiptView.nextCursor : null);
      if (licenseState.key !== key) return;
      receiptView.rows = more ? [...receiptView.rows, ...data.items].slice(-100) : data.items;
      receiptView.nextCursor = data.nextCursor;
      receiptView.message = data.items.length ? '以下为服务端账务；余额已同步。' : '暂未查到记录，不代表进行中的请求未扣费。';
      licenseManager.updateBalance(data);
    } catch (error) {
      if (licenseState.key !== key) return;
      receiptView.message = error.message === 'RATE_LIMITED' ? '请求较频繁，请一分钟后再核对。' : '账务暂时无法确认，请稍后核对，不要重复购买。';
      latestSafeError = 'RECEIPT_CHECK_FAILED';
    } finally {
      if (licenseState.key === key) { receiptView.busy = false; receiptView.nextReadAt = Date.now() + 30000; renderReceiptRows(); }
    }
  }
  function safeSupportSnapshot() {
    const video = currentVideo || document.querySelector('video');
    return { version: SCRIPT_VERSION, time: new Date().toISOString(), page: isExamPage() ? 'exam' : isHelperPage() ? 'video' : 'other',
      paused: typeof manualPaused === 'boolean' ? manualPaused : null,
      licensed: licenseState.verified, remainingSnapshot: licenseState.verified ? licenseState.remaining : null,
      queryPending: billingBusy, latestError: latestSafeError,
      trackingAvailable: !queryJournal.unavailable,
      mediaIssue: typeof courseVideoLoad !== 'undefined' && courseVideoLoad ? describeCourseLoad(courseVideoLoad, video, navigator.onLine).code : null,
      media: diagnosticMedia(video) };
  }
  // LICENSE MODULE START
  const LICENSE_FORMAT_MESSAGE = '格式错误';
  let licenseState = { key: null, remaining: 0, status: null, verified: false };
  function maskLicense(value) {
    const key = String(value || '');
    if (key.length <= 8) return key ? '****' : '未设置';
    return key.slice(0, 4) + '-****-****-' + key.slice(-4);
  }
  class LicenseManager {
    constructor(state, options) {
      this.state = state;
      this.options = options;
      this.storageKey = 'course-helper.acceptance.license.v1';
      this.lastVerifyTime = 0;
      this.initialized = false;
      this.guidePending = false;
      this.busy = false;
      this.generation = 0;
      this.message = '';
    }
    notify() { this.options.onChange?.(); }
    mask() { return maskLicense(this.state.key); }
    reset() {
      Object.assign(this.state, { key: null, remaining: 0, status: null, verified: false });
      this.lastVerifyTime = 0;
    }
    load() {
      this.generation++;
      this.reset();
      try {
        const shared = this.options.shared?.read();
        const raw = shared === undefined ? this.options.storage().getItem(this.storageKey) : shared && JSON.stringify(shared);
        if (!raw) return false;
        const data = JSON.parse(raw);
        if (data?.version !== 1 || !validLicenseFormat(data.licenseKey) ||
            !Number.isSafeInteger(data.remaining) || data.remaining < 0 ||
            !Number.isSafeInteger(data.lastVerifyTime) || data.lastVerifyTime <= 0 || data.status !== 'active') throw Error();
        Object.assign(this.state, { key: data.licenseKey, remaining: data.remaining, status: 'active', verified: true });
        this.lastVerifyTime = data.lastVerifyTime;
        return true;
      } catch {
        try { this.options.storage().removeItem(this.storageKey); } catch {}
        this.message = '本地授权缓存不可用，请重新验证 Token。';
        return false;
      }
    }
    save(mode = 'balance') {
      if (this.options.shared) {
        const shared = this.options.shared.read();
        if (mode !== 'bind' && shared !== undefined && shared?.licenseKey !== this.state.key) return true;
        if (this.options.shared.save(this.state.key, this.state.remaining, this.lastVerifyTime, mode)) {
          try { this.options.storage().removeItem(this.storageKey); } catch {}
          return true;
        }
      }
      try {
        this.options.storage().setItem(this.storageKey, JSON.stringify({ version: 1, licenseKey: this.state.key,
          remaining: this.state.remaining, status: this.state.status, lastVerifyTime: this.lastVerifyTime }));
        return true;
      } catch {
        this.message = '授权有效，但浏览器无法保存；仅本页有效，刷新后需重新验证。';
        return false;
      }
    }
    clear() {
      this.options.shared?.clear(this.state.key);
      this.generation++;
      this.reset();
      this.message = '';
      try { this.options.storage().removeItem(this.storageKey); }
      catch { this.message = '本页授权已清除，但本地存储无法访问；请在浏览器中清理本站授权缓存。'; }
      this.notify();
    }
    errorMessage(code) {
      return tokenVerificationMessages(code);
    }
    handleError(error, key = this.state.key) {
      const code = error?.message;
      this.message = this.errorMessage(code);
      if (code === 'INVALID_LICENSE' || code === 'LICENSE_DISABLED') {
        this.options.shared?.clear(key);
        this.state.verified = false;
        this.state.status = code === 'LICENSE_DISABLED' ? 'disabled' : 'invalid';
        try { this.options.storage().removeItem(this.storageKey); } catch {}
      } else if (code === 'INSUFFICIENT_BALANCE') {
        this.state.remaining = 0;
      }
      this.notify();
    }
    async verify(value, mode = 'bind') {
      if (this.busy) return false;
      const key = String(value || '').trim();
      if (!validLicenseFormat(key)) { this.message = LICENSE_FORMAT_MESSAGE; this.notify(); return false; }
      const generation = this.generation;
      this.busy = true;
      this.message = '正在验证 Token…';
      this.notify();
      try {
        const data = await this.options.balance(key);
        if (generation !== this.generation) return false;
        if (data?.ok !== true || data.status !== 'active' || !Number.isSafeInteger(data.remaining) || data.remaining < 0) throw Error('RESULT_UNCERTAIN');
        Object.assign(this.state, { key, remaining: data.remaining, status: 'active', verified: true });
        this.guidePending = false;
        this.lastVerifyTime = Date.now();
        this.message = data.remaining === 0 ? '授权次数不足，请充值。' : '';
        this.save(mode);
        this.options.onVerified?.();
        return true;
      } catch (error) {
        if (generation === this.generation) this.handleError(error, key);
        return false;
      } finally {
        this.busy = false;
        this.notify();
      }
    }
    syncSharedBinding() {
      const shared = this.options.shared?.read();
      if (shared !== undefined && (shared?.licenseKey ?? null) !== this.state.key) {
        this.load();
        this.notify();
      }
    }
    refreshBalance() {
      if (!this.busy) this.syncSharedBinding();
      if (!this.state.key) { this.options.open?.(); return Promise.resolve(false); }
      return this.verify(this.state.key, 'migrate');
    }
    init() {
      if (this.initialized) return;
      this.initialized = true;
      const restored = this.load();
      this.notify();
      if (restored) void this.refreshBalance(); // one non-blocking refresh; never auto-charge or auto-retry
      else { this.guidePending = true; this.maybeShowGuide(); }
    }
    maybeShowGuide() {
      if (!this.guidePending || this.busy) return;
      if (this.state.verified) { this.guidePending = false; return; }
      if (this.options.deferGuide()) return;
      this.guidePending = false;
      this.options.open?.();
    }
    checkLicenseStatus() {
      if (this.busy) { this.message = '正在验证 Token，请稍后查题。'; this.notify(); return false; }
      this.syncSharedBinding();
      if (this.state.key && !validLicenseFormat(this.state.key)) {
        this.clear();
        this.message = LICENSE_FORMAT_MESSAGE;
        this.notify();
      }
      if (!this.state.key || !this.state.verified || this.state.status !== 'active') {
        this.options.open?.(); return false;
      }
      // The server remains authoritative for funds; a cached zero must not block a recharge/free retry.
      return true;
    }
    updateBalance(data) {
      if (!this.state.verified || !Number.isSafeInteger(data?.remaining) || data.remaining < 0) return;
      this.state.remaining = data.remaining;
      this.message = data.remaining === 0 ? '授权次数不足，请充值。' : '';
      this.save();
      this.notify();
    }
  }
  // LICENSE MODULE END
  let licenseDialog = null;
  let licenseDialogReturnFocus = null;
  let licenseDialogScroll = null;
  function tokenServiceLinks(className) {
    return `<nav class="${className}" aria-label="Token 服务"><a data-token-service="new" href="https://api.axetk.icu/payment-test/portal/#new" target="_blank" rel="noopener noreferrer">获取 Token</a><a data-token-service="topup" href="https://api.axetk.icu/payment-test/portal/#topup" target="_blank" rel="noopener noreferrer" title="自动填入当前 Token，付款前请核对">Token 充值</a></nav>`;
  }
  function bindTokenServiceLinks(container) {
    container.querySelector('[data-token-service="topup"]').onclick = event => {
      const entered = container.querySelector('[data-license-entry], [data-license-inline-entry]')?.value.trim();
      const key = entered || licenseState.key;
      if (!validLicenseFormat(key)) return;
      event.preventDefault();
      // Fragment only: never put the Token in the HTTP query or retain an opener.
      window.open('https://api.axetk.icu/payment-test/portal/#topup?token=' + encodeURIComponent(key), '_blank', 'noopener,noreferrer');
    };
  }
  function getBillingClient() {
    const nativeBillingFetch = (...args) => nativeFetch.call(window, ...args);
    if (!billingClient) billingClient = createBillingClient(tokenBalanceTransport(
      privilegedBillingFetch || nativeBillingFetch,
      privilegedBillingFetch ? nativeBillingFetch : null), () => crypto.randomUUID());
    return billingClient;
  }
  const licenseManager = new LicenseManager(licenseState, {
    storage: () => window.localStorage,
    shared: createSharedLicenseStore(validLicenseFormat),
    balance: key => getBillingClient().balance(key),
    onChange: () => renderLicenseUI(),
    onVerified: () => closeLicenseGuide(),
    open: () => openLicenseGuide(),
    deferGuide: () => [...document.querySelectorAll('video')].some(video => !video.paused && !video.ended)
  });
  function checkLicenseStatus() { return licenseManager.checkLicenseStatus(); }
  function renderLicenseUI() {
    syncBillingPageVisibility();
    renderReceiptRows();
    const set = (selector, text) => {
      const node = billingPanel?.querySelector(selector);
      if (node && node.textContent !== text) node.textContent = text;
    };
    set('[data-license-state]', licenseState.status === 'disabled' ? '已停用' : licenseState.verified ? '正常' : '未授权');
    set('[data-license-remaining]', licenseState.verified ? String(licenseState.remaining) : '—');
    set('[data-license-mask]', licenseManager.mask());
    set('[data-license-note]', licenseManager.message);
    const inlineForm = billingPanel?.querySelector('[data-license-inline]');
    const authorized = licenseState.verified && licenseState.status === 'active';
    if (inlineForm && inlineForm.hidden !== authorized) inlineForm.hidden = authorized;
    billingPanel?.querySelectorAll('[data-license-inline] input').forEach(input => {
      if (authorized && input.value) input.value = '';
    });
    const busy = licenseManager.busy || billingBusy;
    billingPanel?.querySelectorAll('button, input').forEach(button => { if (button.disabled !== busy) button.disabled = busy; });
    const dockChange = helperDock?.querySelector('[data-dock-license-change]');
    if (dockChange) dockChange.disabled = busy;
    for (const root of [helperDock, licenseDialog]) {
      const acquire = root?.querySelector('[data-token-service="new"]');
      if (acquire) acquire.hidden = authorized;
    }
    const dialogMessage = licenseDialog?.querySelector('[data-license-feedback]');
    if (dialogMessage && dialogMessage.textContent !== licenseManager.message) dialogMessage.textContent = licenseManager.message;
    licenseDialog?.querySelectorAll('input, [data-license-verify]').forEach(el => { if (el.disabled !== busy) el.disabled = busy; });
  }
  function isHelperPage() {
    return /^#\/remoteProject\/(?:studyInterface|examine)\/[^/?#]+/.test(location.hash);
  }
  function syncGuideDockVisibility() {
    if (helperDock) helperDock.hidden = !!licenseDialog || !isHelperPage();
  }
  function closeLicenseGuide() {
    if (!licenseDialog) return;
    const dialog = licenseDialog;
    licenseDialog = null;
    dialog.querySelector('input').value = '';
    if (dialog.open) dialog.close();
    dialog.remove();
    if (licenseDialogScroll) {
      for (const [node, properties] of licenseDialogScroll.styles) {
        for (const [name, value, priority] of properties) {
          if (value) node.style.setProperty(name, value, priority);
          else node.style.removeProperty(name);
        }
      }
      window.scrollTo(licenseDialogScroll.x, licenseDialogScroll.y);
      licenseDialogScroll = null;
    }
    syncGuideDockVisibility();
    if (licenseDialogReturnFocus?.isConnected) licenseDialogReturnFocus.focus({ preventScroll: true });
    licenseDialogReturnFocus = null;
  }
  function openLicenseGuide() {
    if (!isHelperPage()) { licenseManager.guidePending = true; return; }
    if (!document.body || licenseDialog) return;
    licenseManager.guidePending = false;
    licenseDialogReturnFocus = document.activeElement;
    licenseDialog = document.createElement('dialog');
    licenseDialog.id = 'course-helper-license-guide';
    licenseDialog.setAttribute('translate', 'no');
    licenseDialog.classList.add('notranslate');
    licenseDialog.setAttribute('aria-label', 'Token');
    // Native modal blocks background input/focus; restore the existing scroll state on dismissal.
    licenseDialog.innerHTML = `
      <style>
        #course-helper-license-guide { position:fixed;left:50%;top:50%;margin:0;transform:translate(-50%,-50%);width:360px;max-width:calc(100vw - 24px);max-height:calc(100dvh - 24px);overflow:auto;overscroll-behavior:contain;box-sizing:border-box;z-index:2147483647;padding:28px;background:#fff;color:#1e293b;border:1px solid #e2e8f0;border-radius:20px;box-shadow:0 24px 80px #0f172a29;font:14px/1.65 "Microsoft YaHei","PingFang SC",system-ui,sans-serif;text-align:left;letter-spacing:0;color-scheme:light; }
        #course-helper-license-guide::backdrop { background:#0f172a66;overflow:hidden;overscroll-behavior:contain;touch-action:none; }
        #course-helper-license-guide * { box-sizing:border-box; }
        #course-helper-license-guide .guide-eyebrow { margin:0 32px 6px 0;color:#64748b;font-size:12px;font-weight:500; }
        #course-helper-license-guide h3 { margin:0 0 6px;color:#0f172a;font-size:28px;font-weight:700;line-height:1.3;letter-spacing:-.5px; }
        #course-helper-license-guide p { margin:0;color:#64748b;font-size:12px;line-height:1.8; }
        #course-helper-license-guide .guide-benefits { display:flex;flex-wrap:wrap;gap:4px 12px;margin:16px 0 22px;padding-bottom:18px;border-bottom:1px solid #eef2f6;color:#64748b;font-size:11px; }
        #course-helper-license-guide form { margin:0; }
        #course-helper-license-guide label { display:block;color:#1e293b;font-size:13px;font-weight:600; }
        #course-helper-license-guide input { display:block;width:100%;min-width:0;height:48px;margin:8px 0 6px;padding:0 12px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;color:#1e293b;font:14px/1.5 "Microsoft YaHei","PingFang SC",system-ui,sans-serif; }
        #course-helper-license-guide input::placeholder { color:#94a3b8;font-size:12px; }
        #course-helper-license-guide input:focus { border-color:#315fee;background:#fff; }
        #course-helper-license-guide .guide-hint { margin:0 0 16px;color:#64748b;font-size:11px; }
        #course-helper-license-guide .guide-service-hint { margin:0 0 10px;color:#64748b;font-size:11px; }
        #course-helper-license-guide button { appearance:none;font:inherit;cursor:pointer; }
        #course-helper-license-guide .guide-payment-links { display:flex;gap:10px;margin:0 0 12px;padding:0; }
        #course-helper-license-guide .guide-payment-links a { display:flex;align-items:center;justify-content:center;flex:1;min-width:0;min-height:46px;padding:10px 6px;border:1px solid #c9d8ff;border-radius:10px;color:#2452d2;background:#eef3ff;text-align:center;text-decoration:none;font-size:14px;font-weight:700;white-space:nowrap; }
        #course-helper-license-guide .guide-payment-links a:hover { border-color:#315fee;background:#e2ebff; }
        #course-helper-license-guide [data-license-verify] { display:block;width:100%;min-height:48px;padding:10px 14px;border:1px solid #2759db;border-radius:10px;background:#2759db;color:#fff;font-size:14px;font-weight:700; }
        #course-helper-license-guide [data-license-verify]:hover { background:#1f49bc; }
        #course-helper-license-guide [data-license-later] { display:block;width:100%;margin:12px auto 0;padding:6px 8px;border:0;background:transparent;color:#64748b;font-size:12px; }
        #course-helper-license-guide [data-license-later]:hover { color:#1e293b; }
        #course-helper-license-guide [data-license-close] { position:absolute;right:16px;top:16px;width:30px;height:30px;padding:0;border:0;border-radius:8px;background:transparent;color:#64748b;font:22px/30px system-ui,sans-serif; }
        #course-helper-license-guide [data-license-close]:hover { background:#f1f5f9; }
        #course-helper-license-guide button:focus-visible, #course-helper-license-guide input:focus-visible, #course-helper-license-guide a:focus-visible { outline:2px solid #315fee;outline-offset:3px; }
        #course-helper-license-guide [data-license-feedback] { margin-top:12px;padding:9px 11px;border:1px solid #fde4c4;border-radius:8px;background:#fff8eb;color:#975d17;font-size:12px;line-height:1.65;overflow-wrap:anywhere; }
        #course-helper-license-guide [data-license-feedback]:empty { display:none; }
        #course-helper-license-guide button:disabled, #course-helper-license-guide input:disabled { opacity:.55;cursor:wait; }
        @media(max-width:400px) { #course-helper-license-guide { padding:24px 20px; } }
      </style>
      <button type="button" data-license-close aria-label="关闭 Token 弹窗">×</button>
      <div class="guide-eyebrow">课程助手</div>
      <h3>Token</h3>
      <p>验证 Token，即可使用查题服务。</p>
      <div class="guide-benefits"><span>验证使用权限</span><span>查询剩余次数</span><span>记录购买次数</span></div>
      <form>
        <label>你的 Token<input type="password" data-license-entry autofocus autocomplete="off" spellcheck="false" placeholder="请粘贴完整的 Token" aria-label="请输入 Token" aria-describedby="course-helper-license-hint"></label>
        <p class="guide-hint" id="course-helper-license-hint">验证后保存在本机浏览器，无需每次输入。</p>
        <p class="guide-service-hint">购买后回来验证 Token，充值后点击“刷新余额”。</p>
        ${tokenServiceLinks('guide-payment-links')}
        <button type="submit" data-license-verify>验证 Token</button>
        <button type="button" data-license-later>稍后再说，继续浏览</button>
      </form>
      <div data-license-feedback role="status" aria-live="polite"></div>`;
    licenseDialog.querySelector('form').onsubmit = event => {
      event.preventDefault();
      if (!billingBusy) void licenseManager.verify(licenseDialog.querySelector('input').value);
    };
    licenseDialog.querySelector('[data-license-later]').onclick = closeLicenseGuide;
    licenseDialog.querySelector('[data-license-close]').onclick = closeLicenseGuide;
    bindTokenServiceLinks(licenseDialog);
    const dialog = licenseDialog;
    dialog.addEventListener('cancel', event => { event.preventDefault(); closeLicenseGuide(); });
    dialog.addEventListener('close', () => { if (licenseDialog === dialog) closeLicenseGuide(); });
    for (const type of ['click', 'input', 'change', 'keydown']) licenseDialog.addEventListener(type, event => event.stopPropagation());
    document.body.appendChild(licenseDialog);
    syncGuideDockVisibility();
    renderLicenseUI();
    licenseDialogScroll = { x: window.scrollX, y: window.scrollY,
      styles: [document.documentElement, document.body].map(node => [node,
        ['overflow-x', 'overflow-y'].map(name => [name, node.style.getPropertyValue(name), node.style.getPropertyPriority(name)])]) };
    for (const [node] of licenseDialogScroll.styles) node.style.setProperty('overflow', 'hidden', 'important');
    dialog.showModal();
    licenseDialog.querySelector('input').focus({ preventScroll: true });
  }
  function changeLicense() {
    if (billingBusy || licenseManager.busy || !window.confirm('确认更换Token？')) return;
    licenseManager.clear();
    // Keep old query id/result for audit; existing mismatch guard prevents billing it to another key.
    openLicenseGuide();
  }
  window.addEventListener('storage', event => {
    if (!licenseManager.initialized || (event.key !== null && event.key !== licenseManager.storageKey)) return;
    licenseManager.load();
    renderLicenseUI(); // no unsolicited dialog, no auto-charge, no interference with playback
  });
  let billingCandidate = null;
  let billingJob = null;
  let billingPanel = null;
  let billingBusy = false;
  let billingClient = null;
  let billingPrefetch = null;
  function maybeAutoQuery() {
    const candidate = billingCandidate;
    if (!candidate || !isExamPage() || manualPaused || billingBusy || licenseManager.busy ||
        candidate.autoAttempted || !isCurrentExamResponse(candidate.request)) return;
    // Manual attempts also consume the automatic opportunity, including ambiguous failures.
    if (billingJob) { candidate.autoAttempted = true; return; }
    if (!licenseState.key || !licenseState.verified || licenseState.status !== 'active') {
      if (!candidate.guideOffered) {
        candidate.guideOffered = true;
        checkLicenseStatus();
        billingMessage('请先验证 Token，验证成功后将自动按余额查题：一道答案扣1次。');
      }
      return;
    }
    candidate.autoAttempted = true; // synchronous latch before HTTP; no timer-driven retries
    void runBillingAction('auto');
  }
  let helperDock = null;
  function ensureHelperDock() {
    if (helperDock?.isConnected) return helperDock;
    if (!document.body) return null;
    const style = document.createElement('style');
    style.textContent = `
      #course-helper-dock { position:fixed;right:16px;top:72px;width:300px;max-width:calc(100vw - 24px);z-index:2147483647;color:#24334b;background:#f8fafc;border:1px solid #dce4ee;border-radius:18px;box-shadow:0 12px 40px #172b4d24;font:13px/1.6 system-ui,"Microsoft YaHei",sans-serif;overflow:hidden;text-align:left;color-scheme:light; }
      #course-helper-dock, #course-helper-dock * { box-sizing:border-box; }
      #course-helper-dock[hidden] { display:none!important; }
      #course-helper-dock .helper-head { display:flex;align-items:center;justify-content:space-between;padding:14px 16px;background:#fff;border-bottom:1px solid #e8edf4; }
      #course-helper-dock .helper-title { font-size:15px;font-weight:750;color:#14253f; }
      #course-helper-dock .helper-subtitle { font-size:11px;color:#77869b;letter-spacing:.5px; }
      #course-helper-dock button { font:inherit;cursor:pointer;transition:filter .15s; }
      #course-helper-dock button:hover { filter:brightness(.95); }
      #course-helper-dock button:focus-visible, #course-helper-dock input:focus-visible, #course-helper-dock summary:focus-visible { outline:2px solid #4f7cff;outline-offset:2px; }
      #course-helper-dock [data-dock-toggle] { padding:5px 10px;background:#eef3fb;color:#466080;border:0;border-radius:8px;font-size:12px; }
      #course-helper-dock .helper-body { padding:12px;max-height:calc(100dvh - 230px);overflow:auto;overscroll-behavior:contain; }
      #course-helper-dock .helper-body[hidden] { display:none; }
      #course-helper-dock .helper-status-slot:empty { display:none; }
      #course-helper-dock .helper-status-slot:not(:empty)::before { content:'运行状态';display:block;font-size:11px;font-weight:650;color:#75839a;margin:0 0 7px 2px; }
      #course-helper-dock .helper-status { position:static!important;transform:none!important;min-width:0!important;max-width:none!important;width:100%!important;margin:0 0 10px!important;padding:11px 13px!important;box-shadow:none!important;border:0!important;border-radius:10px!important;font-size:12px!important;line-height:1.7!important;white-space:pre-wrap!important;text-align:left!important;overflow-wrap:anywhere; }
      #course-helper-dock .helper-pause-slot { padding:0 12px 12px;background:#f8fafc; }
      #course-helper-dock .helper-pause-slot:empty { display:none; }
      #course-helper-dock .helper-pause { position:static!important;min-width:0!important;width:100%!important;padding:10px 12px!important;border-radius:10px!important;font-size:13px!important;box-shadow:none!important; }
      #course-helper-dock .helper-billing { position:static!important;width:auto!important;max-height:none!important;overflow:visible!important;background:#fff!important;color:#24334b!important;padding:12px!important;border:1px solid #e3eaf3!important;border-radius:12px!important;font:inherit!important; }
      #course-helper-dock .helper-billing summary { cursor:pointer;font-weight:700;color:#264772;margin-bottom:10px; }
      #course-helper-dock .helper-billing label { display:block;font-size:12px;color:#697a92; }
      #course-helper-dock .helper-billing input { display:block;width:100%!important;margin:5px 0 10px;padding:9px 10px;background:#f8fafc;border:1px solid #dce4ef;border-radius:8px;color:#172b4d;font:inherit; }
      #course-helper-dock .helper-billing div:has(>button) { display:flex;gap:7px;margin:7px 0; }
      #course-helper-dock .helper-billing button { flex:1;padding:8px 5px;border:1px solid #dfe7f2;border-radius:8px;background:#f5f8fd;color:#425b7c;font-size:12px; }
      #course-helper-dock [data-license-inline][hidden] { display:none!important; }
      #course-helper-dock [data-exam-retry][hidden] { display:none!important; }
      #course-helper-dock [data-receipt-more][hidden] { display:none!important; }
      #course-helper-dock .helper-receipt { border-bottom:1px solid #edf0f5;padding:8px 0;font-size:11px;white-space:pre-wrap;overflow-wrap:anywhere; }
      #course-helper-dock [data-receipt-list] { max-height:210px;overflow:auto; }
      #course-helper-dock [data-billing-detail] { font-size:11px;color:#66758a;margin-top:8px; }
      #course-helper-dock .helper-billing [data-new] { color:#a66825; }
      #course-helper-dock .helper-billing button:disabled { opacity:.45;cursor:wait; }
      #course-helper-dock small { display:block;color:#8995a8;font-size:11px;line-height:1.65;margin-top:10px; }
      #course-helper-dock [data-billing-status] { background:#f0f5ff;border-radius:8px;padding:10px;margin-top:10px;font-size:12px;color:#416087;line-height:1.7; }
      @media(max-width:600px) { #course-helper-dock { right:8px;top:12px;width:280px; } #course-helper-dock .helper-body { max-height:calc(100dvh - 160px); } }
      /* Compact edition: open by default, manual collapse stays respected. */
      #course-helper-dock { top:auto;bottom:16px;right:12px;width:260px;border-radius:12px;box-shadow:0 4px 18px #172b4d1a; }
      #course-helper-dock[data-collapsed] { width:180px; }
      #course-helper-dock .helper-head { padding:7px 9px;gap:7px;min-height:42px;border-bottom:0; }
      #course-helper-dock .helper-title { font-size:12px;font-weight:650;white-space:nowrap; }
      #course-helper-dock [data-dock-toggle] { padding:4px 7px;white-space:nowrap;font-size:11px; }
      #course-helper-dock [data-dock-toggle][data-notice]::after { content:'';display:inline-block;width:5px;height:5px;background:#315fee;border-radius:50%;margin-left:3px;vertical-align:middle; }
      #course-helper-dock .helper-pause-slot { padding:0;background:none;margin-left:auto; }
      #course-helper-dock .helper-pause { padding:4px 8px!important;font-size:11px!important;border-radius:6px!important;white-space:nowrap;line-height:1.6!important;font-weight:500!important; }
      #course-helper-dock .helper-body { padding:0 9px 9px;max-height:min(360px,calc(100dvh - 224px)); }
      #course-helper-dock .helper-status-slot:not(:empty)::before { display:none; }
      #course-helper-dock .helper-status { margin:0 0 7px!important;padding:7px 9px!important;font-size:11px!important;line-height:1.5!important;border-radius:7px!important;max-height:100px;overflow:auto; }
      #course-helper-dock .helper-billing { padding:9px!important;border-radius:8px!important; }
      #course-helper-dock .helper-billing summary { margin-bottom:6px;font-size:12px; }
      #course-helper-dock .helper-billing input { padding:6px 8px;margin:4px 0 7px; }
      #course-helper-dock .helper-billing button { padding:6px 4px; }
      #course-helper-dock .helper-advanced { margin-top:7px;border-top:1px solid #edf0f5;padding-top:5px; }
      #course-helper-dock .helper-advanced summary { color:#8995a8;font-size:11px;font-weight:400;margin:0; }
      #course-helper-dock [data-billing-status] { background:transparent;padding:0;margin-top:7px;font-size:11px;max-height:110px;overflow:auto; }
      #course-helper-dock small { margin-top:6px; }
      @media(max-width:600px) { #course-helper-dock { right:8px;bottom:8px;top:auto; } }
      #course-helper-dock > .helper-status-slot:not(:empty) { padding:0 9px 7px; }
      #course-helper-dock .helper-status { cursor:pointer!important;margin-bottom:0!important; }
      #course-helper-dock .helper-status::after { content:attr(data-action);display:block;font-size:10px;opacity:.8;margin-top:3px; }
      #course-helper-dock .helper-payment-links { display:flex;gap:8px;margin:5px 9px 9px;padding:8px 0 0;border-top:1px solid #dce5f5; }
      #course-helper-dock .helper-payment-links a { display:flex;align-items:center;justify-content:center;flex:1;min-width:0;min-height:42px;padding:9px 4px;border:1px solid #2759db;border-radius:8px;color:#fff;background:#2759db;box-shadow:0 2px 6px #2759db26;text-align:center;text-decoration:none;font-size:12px;font-weight:700;white-space:nowrap; }
      #course-helper-dock .helper-payment-links a:hover { background:#1f49bc;box-shadow:0 3px 8px #2759db38; }
      #course-helper-dock .helper-payment-links a:focus-visible { outline:2px solid #4f7cff;outline-offset:2px; }
      #course-helper-dock .helper-payment-links [hidden], #course-helper-license-guide .guide-payment-links [hidden] { display:none!important; }
      #course-helper-dock [data-dock-license-change] { margin:0 9px 8px;padding:4px 7px;border:1px solid #dfe7f2;border-radius:8px;background:#eef3fb;color:#425b7c;font-size:11px; }
    `;
    helperDock = document.createElement('section');
    helperDock.id = 'course-helper-dock';
    helperDock.setAttribute('translate', 'no');
    helperDock.classList.add('notranslate');
    helperDock.setAttribute('aria-label', '课程助手控制台');
    helperDock.innerHTML = '<header class="helper-head"><span class="helper-title">学习助手</span><button type="button" data-dock-toggle aria-expanded="true" aria-controls="course-helper-body">收起</button></header><div class="helper-status-slot"></div>'+tokenServiceLinks('helper-payment-links')+'<button type="button" data-dock-license-change>更换 Token</button><div id="course-helper-body" class="helper-body"><div class="helper-billing-slot"></div></div>';
    helperDock.prepend(style);
    henanDiagnosticExport.mount(helperDock);
    bindTokenServiceLinks(helperDock);
    helperDock.querySelector('[data-dock-license-change]').onclick = changeLicense;
    const toggle = helperDock.querySelector('[data-dock-toggle]');
    toggle.onclick = () => {
      const body = helperDock.querySelector('.helper-body');
      body.hidden = !body.hidden;
      toggle.textContent = body.hidden ? '展开' : '收起';
      toggle.setAttribute('aria-expanded', String(!body.hidden));
      helperDock.toggleAttribute('data-collapsed', body.hidden);
      if (!body.hidden) toggle.removeAttribute('data-notice');
    };
    for (const name of ['click', 'input', 'change', 'keydown']) helperDock.addEventListener(name, event => event.stopPropagation());
    document.body.appendChild(helperDock);
    syncGuideDockVisibility();
    return helperDock;
  }
  function mountHelperControl(element, slot, className) {
    const dock = ensureHelperDock();
    if (!dock) return;
    element.classList.add(className);
    dock.querySelector(slot).appendChild(element);
  }

  function billingMessage(message) {
    const output = billingPanel?.querySelector('[data-billing-status]');
    const detail = billingPanel?.querySelector('[data-billing-detail]');
    if (detail) detail.textContent = message;
    const brief = message.split('\n').filter(line => !/^requestId:|^余额快照：/.test(line)).slice(0, 2).join('\n');
    if (output && output.textContent !== brief) {
      output.textContent = brief;
      if (helperDock?.hasAttribute('data-collapsed')) helperDock.querySelector('[data-dock-toggle]').setAttribute('data-notice', '');
    }
  }
  function syncBillingPageVisibility() {
    if (!isHelperPage() && licenseDialog) { closeLicenseGuide(); if (!licenseState.verified) licenseManager.guidePending = true; }
    syncGuideDockVisibility();
    const details = billingPanel?.querySelector('[data-exam-retry]');
    if (!details) return;
    const hidden = !isExamPage();
    if (details.hidden !== hidden) details.hidden = hidden;
    if (hidden && details.open) details.open = false;
  }
  function ensureBillingPanel() {
    if (!document.body) return;
    if (!isHelperPage()) { syncBillingPageVisibility(); return; }
    if (billingPanel) { syncBillingPageVisibility(); licenseManager.maybeShowGuide(); maybeAutoQuery(); return; }
    billingPanel = document.createElement('div');
    billingPanel.style.cssText = 'position:fixed;left:12px;top:70px;z-index:2147483647;background:white;color:#222;padding:12px;border:1px solid #bbb;border-radius:8px;width:270px;font:13px/1.6 sans-serif;max-height:70vh;overflow:auto';
    billingPanel.innerHTML = '<div>授权状态：<strong data-license-state>未授权</strong></div><div>剩余次数：<strong data-license-remaining>—</strong></div><div data-license-note style="font-size:11px;color:#a36020"></div><div>Token：<span data-license-mask>未设置</span></div><div><button type="button" data-balance>刷新余额</button></div><div data-billing-status style="white-space:pre-wrap;overflow-wrap:anywhere">等待进入考试。</div><details class="helper-advanced" data-exam-retry hidden><summary>重试与说明</summary><div><button type="button" data-retry>原请求重试</button><button type="button" data-new>新建收费请求</button></div><small>一道有效答案扣1次。答案不足时暂停，不自动重试。重试缓存丢失可能再次收费；新请求可能重复购买。</small></details><details class="helper-advanced" data-general-details><summary>查询记录与详情</summary><div><button type="button" data-receipt-refresh>核对账务 / 刷新记录</button><button type="button" data-receipt-more hidden>更早记录</button></div><small data-receipt-note></small><div data-receipt-list></div><div data-billing-detail style="white-space:pre-wrap;overflow-wrap:anywhere"></div><div><span>v5.5.56</span></div></details>';
    // Isolate helper controls from the site's delegated exam input handlers.
    for (const name of ['click', 'input', 'change', 'keydown']) billingPanel.addEventListener(name, event => event.stopPropagation());
    billingPanel.querySelector('[data-balance]').onclick = () => runBillingAction('balance');
    billingPanel.querySelector('[data-retry]').onclick = () => runBillingAction('retry');
    billingPanel.querySelector('[data-new]').onclick = () => runBillingAction('new');
    mountHelperControl(billingPanel, '.helper-billing-slot', 'helper-billing');
    const autoNotice = document.createElement('small');
    autoNotice.textContent = '进入考试自动查题，一题扣1次。刷新或重新进入可能再次扣费。';
    billingPanel.querySelector('[data-general-details]').append(autoNotice);
    billingPanel.querySelector('[data-license-mask]').parentElement.remove();
    const masked = document.createElement('div'); masked.innerHTML = 'Token：<span data-license-mask>未设置</span>';
    billingPanel.querySelector('[data-general-details]').prepend(masked);
    // Keep summary first even after adding the masked code.
    billingPanel.querySelector('[data-general-details]').prepend(billingPanel.querySelector('[data-general-details] summary'));
    billingPanel.querySelector('[data-receipt-refresh]').onclick = () => refreshReceipts();
    billingPanel.querySelector('[data-receipt-more]').onclick = () => refreshReceipts(true);
    const inlineForm = document.createElement('form');
    inlineForm.setAttribute('data-license-inline', '');
    inlineForm.style.marginTop = '8px';
    inlineForm.innerHTML = '<label>Token<input type="password" data-license-inline-entry autocomplete="off" spellcheck="false" placeholder="请粘贴完整的 Token" aria-label="面板Token"></label><div><button type="submit" data-license-save>保存</button></div>';
    billingPanel.querySelector('[data-license-note]').after(inlineForm);
    inlineForm.onsubmit = event => {
      event.preventDefault();
      if (!billingBusy && !licenseManager.busy) void licenseManager.verify(inlineForm.querySelector('input').value);
    };
    licenseManager.init();
    renderLicenseUI();
  }
  function acceptBillingContext(context, request) {
    if (!isCurrentExamResponse(request)) {
      if (request && !request.route && request.sessionId === examSessionId) billingPrefetch = { context, request };
      return;
    }
    ensureBillingPanel();
    if (!context) { billingMessage('未获取到完整题目信息，未发起收费。请重新进入考试。'); return; }
    const key = JSON.stringify([examSessionId, context.memberId, context.coursesId, context.sourcePlatform || null, context.questionHints || null]);
    if (billingCandidate?.key === key) { billingCandidate.context = context; maybeAutoQuery(); return; }
    const changedAfterQuery = billingCandidate?.autoAttempted && billingCandidate.request?.sessionId === examSessionId &&
      billingCandidate.context?.memberId === context.memberId && billingCandidate.context?.coursesId === context.coursesId;
    billingCandidate = { key, context, request: captureExamRequest() };
    if (changedAfterQuery) billingCandidate.autoAttempted = true;
    billingJob = null;
    questions = [];
    billingMessage(changedAfterQuery ? '本场题目已变化，已停止自动查题；请核对原请求后再重新购买。' :
      context.questionHints ? '优先查题库，缺失答案从本页面补充；每道有效答案扣1次。' : '正在等待本场题目信息，未发起收费。');
    maybeAutoQuery();
  }
  async function runBillingAction(action) {
    if (billingBusy || licenseManager.busy || receiptView.busy) return;
    if (action === 'balance') { await licenseManager.refreshBalance(); return; }
    if (!checkLicenseStatus()) return;
    const license = licenseState.key;
    const candidate = billingCandidate;
    const current = () => licenseState.key === license && candidate === billingCandidate && isCurrentExamResponse(candidate?.request);
    if (!candidate || !current()) { billingMessage('未捕获当前考试请求，请进入考试后再查题。'); return; }
    if (billingJob && billingJob.licenseKey !== license && action !== 'new') {
      billingMessage('Token已更换，请先核对原账户账务。'); return;
    }
    candidate.autoAttempted = true;
    billingBusy = true;
    renderLicenseUI();
    let identity = null, job = null, stage = 'prepare', serverRetry = false;
    try {
      identity = await billingIdentity(candidate, license);
      if (!current()) return;
      const client = getBillingClient();
      const previous = queryJournal.find(identity.scope);
      const cached = rememberedAnswers(identity.scope);
      const memory = cached && (!previous || (previous.requestId === cached.requestId && previous.state === 'success')) ? cached : null;
      if (action === 'new') billingJob = null;
      if (!billingJob && memory && action !== 'new') {
        billingJob = { ...client.makeJob(candidate.context, license), requestId: memory.requestId, result: memory.result, attempted: true };
      }
      if (previous && ((!billingJob && !memory) || (billingJob?.attempted && !billingJob.result))) {
        stage = 'reconcile';
        billingMessage('正在核对原请求账务，不会重复发送收费请求。');
        const receipt = await client.receipts(license, previous.requestId);
        if (!current()) return;
        licenseManager.updateBalance(receipt);
        let outcome = receiptOutcome(receipt, previous.requestId);
        // A received explicit rejection (e.g. rate limit) may precede ledger creation.
        // A missing row alone still never settles a processing/uncertain request.
        if (outcome === 'unknown' && !receipt.items.length && previous.state === 'failed' && previous.cost === 0) outcome = 'failed';
        if (!['success', 'failed'].includes(outcome)) {
          billingMessage(outcome === 'processing' ? '原请求仍在处理中，扣费结果待确认。请稍后在详情中核对账务。' :
            '原请求结果待确认，可能已扣费。请先核对账务，本次未复购。');
          latestSafeError = 'RECEIPT_UNCERTAIN'; return;
        }
        const execution = receipt.items.find(row => row.requestId === previous.requestId && !row.archived);
        const age = Date.parse(receipt.serverTime) - Date.parse(execution?.completedAt);
        // Preserve the server's free same-ID/cache-hit retry window. Cache misses may
        // recharge under the existing policy; after expiry use one new request ID.
        serverRetry = outcome === 'success' && action !== 'new' && age >= 0 && age <= 30000;
        if (action === 'retry' || serverRetry) {
          billingJob = { ...client.makeJob(candidate.context, license), requestId: previous.requestId, attempted: true };
        } else {
          billingMessage(outcome === 'success' ? '已确认原请求成功，答案已丢失；正在按当前余额重新购买。' :
            '已确认上次请求失败，本次重新查询；成功返回答案才扣费。');
        }
      }
      if (!current()) return;
      if (action === 'retry' && !billingJob) { billingMessage('没有可重试的请求。'); return; }
      if (!billingJob) {
        billingJob = client.makeJob(candidate.context, license);
        questions = []; answeredPages.clear();
      }
      job = billingJob;
      const reusedLocally = !!job.result;
      // No answers or platform credentials are written to browser storage.
      if (!reusedLocally && !queryJournal.begin({ ...identity, requestId: job.requestId }, previous)) {
        latestSafeError = 'REQUEST_TRACKING_UNAVAILABLE';
        billingJob = null;
        billingMessage(trackingWarning);
        return;
      }
      stage = 'query';
      billingMessage(reusedLocally ? '正在恢复本场已购答案，不新增扣费。' : '正在查询，请勿刷新；按实际返回题数扣费。');
      const data = await client.query(job, action === 'retry' || serverRetry);
      queryJournal.put({ ...identity, requestId: job.requestId, state: 'success', count: data.questionCount,
        cost: reusedLocally ? (queryJournal.find(identity.scope)?.cost ?? data.charged) : data.charged });
      rememberPaidAnswers(identity.scope, job);
      latestSafeError = null;
      if (licenseState.key !== license) { billingMessage('授权已切换，本次结果未应用，请核对原账户账务。'); return; }
      // A reused result contains an old balance snapshot; never overwrite a newer balance with it.
      if (shouldUpdateBalance(data, reusedLocally)) licenseManager.updateBalance(data);
      if (!current()) {
        billingMessage(`请求已完成，页面已切换，未填入答案。本次扣费 ${reusedLocally ? 0 : data.charged} 次。\nrequestId: ${job.requestId}`); return;
      }
      loadAnswers(data);
      billingMessage(`本场已获得 ${data.questionCount} 道答案 · ${reusedLocally ? '复用已购答案，新增扣费 0 次' : '本次扣费 ' + data.charged + ' 次'}。\n未获得答案的题目暂停，不自动补购。\nrequestId: ${job.requestId}` +
        (queryJournal.unavailable ? '\n浏览器无法保存请求追踪；刷新后可能无法核对原请求。' : ''));
    } catch (error) {
      const safeCodes = ['INVALID_LICENSE', 'LICENSE_DISABLED', 'INSUFFICIENT_BALANCE', 'RATE_LIMITED', 'CLIENT_BUSY',
        'UPSTREAM_TIMEOUT', 'UPSTREAM_NETWORK_ERROR', 'UPSTREAM_HTTP_ERROR', 'UPSTREAM_NON_JSON', 'UPSTREAM_DATA_INVALID',
        'NO_VALID_QUESTIONS', 'QUESTION_BANK_MISS', 'INVALID_REQUEST', 'PAYLOAD_TOO_LARGE', 'PREVIOUS_REQUEST_FAILED', 'IDEMPOTENCY_KEY_EXPIRED'];
      const known = safeCodes.includes(error.message);
      latestSafeError = known ? error.message : 'RESULT_UNCERTAIN';
      if (stage === 'query' && job && identity) queryJournal.put({ ...identity, requestId: job.requestId,
        state: known ? 'failed' : 'uncertain', cost: known ? 0 : null });
      if (licenseState.key !== license) return;
      if (['INVALID_LICENSE', 'LICENSE_DISABLED', 'INSUFFICIENT_BALANCE'].includes(error.message)) licenseManager.handleError(error);
      const messages = {
        INVALID_LICENSE: 'Token无效，请检查输入。', LICENSE_DISABLED: 'Token已停用，请联系客服。',
        INSUFFICIENT_BALANCE: '授权次数不足，请充值。本次未新增扣费。',
        RATE_LIMITED: '请求较频繁，请一分钟后再试；不会自动重试。', CLIENT_BUSY: '已有请求处理中，请稍候。',
        IDEMPOTENCY_KEY_EXPIRED: '原请求已过期，请先核对账务；重新进入考试将按余额复购。',
        REQUEST_IN_PROGRESS: '原请求仍在处理中，扣费结果待确认，请勿重复购买。',
        PREVIOUS_REQUEST_FAILED: '原请求已失败，本次未新增扣费。',
        UPSTREAM_TIMEOUT: '题库响应超时，本次未新增扣费。', UPSTREAM_NETWORK_ERROR: '题库连接失败，本次未新增扣费。',
        UPSTREAM_HTTP_ERROR: '题库请求未成功，请检查平台登录状态；本次未新增扣费。',
        UPSTREAM_NON_JSON: '题库响应异常，本次未新增扣费。', UPSTREAM_DATA_INVALID: '题目数据异常，本次未新增扣费。',
        NO_VALID_QUESTIONS: '未获得有效答案，本次未新增扣费。',
        QUESTION_BANK_MISS: '题库未命中且页面未提供完整答案，本次未扣费。',
        INVALID_REQUEST: '查题参数不完整，请重新进入考试。', PAYLOAD_TOO_LARGE: '查题参数过多，本次未新增扣费。'
      };
      billingMessage(stage === 'prepare' ? '请求准备未完成，本次未发起收费查询，请稍后再试。' :
        stage === 'reconcile' ? '原请求账务暂时无法确认，可能已扣费。本次未复购，请稍后核对。' :
        (messages[error.message] || '查询结果待确认，可能已扣费。请在详情中核对账务，不要重复购买。') +
        (job ? `\nrequestId: ${job.requestId}` : ''));
    } finally {
      billingBusy = false;
      renderLicenseUI();
    }
  }
  const VIDEO_MARK = 'data-course-helper-ready';
  const API_PATH = '/xxpt/api/exam/getCoursesExamList';
  const AUTO_SUBMIT = true;
  const COURSE_TEST_VOLUME = 0; // 0%，通过滑块事件调整，不直接设置媒体属性。
  const DISABLE_FAST_FORWARD_RESPONSE_TEST = false; // 对照测试恢复原网页快进处理；不伪造学习进度。
  const HENAN_COURSE_INFO_PATH = '/xxpt/api/courses/getCoursesInfo';
  const HENAN_EXAM_SUBMIT_PATH = '/xxpt/api/exam/checkExamAnswer';
  const HENAN_SAVE_TIME_PATH = '/xxpt/api/courses/saveCoursesTime';
  const HENAN_HLS_RE = /\.(?:m3u8|ts|m4s|mp4)(?:\?|$)/i;
  const HENAN_STREAM_RECOVERY_KEY = 'course-helper.henan-stream-recovery.v1';
  const HENAN_STREAM_RESUME_KEY = 'course-helper.henan-stream-resume.v1';
  const HENAN_AUTOMATION_RESUME_KEY = 'course-helper.henan-automation-resume.v1';
  const HENAN_REOPENED_LESSON = 'course-helper.henan-reopened-lesson.v1';
  const HENAN_LESSON_ROW = '.listRight li.flexbtw.mousePointer[id]';
  let initialStudyHash = location.hash.split('?')[0];
  document.addEventListener('click', event => {
    const row = initialStudyHash && event.target?.closest?.(HENAN_LESSON_ROW);
    if (row && !row.querySelector('.indexLeft.animat')) {
      initialStudyHash = '';
      initialLesson = null;
    }
  }, true);
  const henanStreamState = { courseId: '', expiry: 0, hits403: 0, recent403: [], last403At: 0, lastRecoverAt: 0, pending: false };
  const henanHlsXHRObserved = new WeakSet();
  let henanMemberId = null;
  let henanLastTopUpKey = '';
  const progressReportDiagnostic = { requests: 0, responses: 0, networkFailures: 0, httpFailures: 0, lastRequestAt: null, lastResponseAt: null };
  let progressRequestId = 0;
  const progressXHRContexts = new WeakMap();
  const progressXHRObserved = new WeakSet();
  const fastForwardRollbackBlocks = new WeakMap();
  const courseVolumeUISync = new WeakMap();
  const STATUS_WORDS = ['待考试', '学习中', '未学习', '已学习'];
  const STATUS_WORD_SET = new Set(STATUS_WORDS);
  const STATUS_NODE_SELECTOR = 'span, div, p, label, em, i';
  const ACTION_SELECTOR = 'button, a, [role="button"], .el-button, .ant-btn';
  const continuableVideos = new WeakSet();
  const manualPlaybackRequests = new WeakMap();
  const backgroundPausedVideos = new WeakSet();
  const backgroundPlayPending = new WeakMap();
  const backgroundLastAttempt = new WeakMap();
  let backgroundResumeTimer = null;

  // 保存原生读取方式：网页看到的状态与恢复、音量、诊断使用的真实状态分开。
  function findDocumentGetter(name) {
    for (let owner = document; owner; owner = Object.getPrototypeOf(owner)) {
      const descriptor = Object.getOwnPropertyDescriptor(owner, name);
      if (descriptor) return descriptor.get || null;
    }
    return null;
  }
  const nativeHiddenGetter = findDocumentGetter('hidden');
  const nativeVisibilityGetter = findDocumentGetter('visibilityState');
  const nativeDocumentHasFocus = document.hasFocus;
  const visibilityProtectionHooks = { hidden: false, visibilityState: false, hasFocus: false };
  function realDocumentHidden() {
    return nativeHiddenGetter ? Reflect.apply(nativeHiddenGetter, document, []) : document.hidden;
  }
  function realDocumentVisibility() {
    return nativeVisibilityGetter ? Reflect.apply(nativeVisibilityGetter, document, []) : document.visibilityState;
  }
  function realDocumentHasFocus() {
    return Reflect.apply(nativeDocumentHasFocus, document, []);
  }
  function protectCourseVisibility() {
    if (isExamPage()) return automationStarted && !manualPaused;
    return !!(canContinueCourseFlow(currentVideo, true) && currentVideo.readyState >= 2 && !currentVideo.error);
  }
  function installCourseVisibilityProtection() {
    for (const [name, getter, protectedValue] of [
      ['hidden', nativeHiddenGetter, false], ['visibilityState', nativeVisibilityGetter, 'visible']
    ]) {
      if (!getter) continue;
      try {
        Object.defineProperty(document, name, {
          configurable: true, enumerable: true,
          get() {
            // 保留原生 receiver 检查；不为其他 Document 或非法调用伪造结果。
            const realValue = Reflect.apply(getter, this, []);
            return this === document && protectCourseVisibility() ? protectedValue : realValue;
          }
        });
        visibilityProtectionHooks[name] = true;
      } catch (error) {
        console.warn('[课程助手] 可见性保护未安装', name, String(error));
      }
    }
    try {
      Object.defineProperty(document, 'hasFocus', {
        configurable: true, writable: true,
        value: function(...args) {
          const realValue = Reflect.apply(nativeDocumentHasFocus, this, args);
          return this === document && protectCourseVisibility() ? true : realValue;
        }
      });
      visibilityProtectionHooks.hasFocus = true;
    } catch (error) {
      console.warn('[课程助手] 焦点保护未安装', String(error));
    }
  }

  let automationStarted = false;
  let currentVideo = null;
  let courseStatusBox = null;
  let courseStatusColor = '';
  let courseStatusClickable = null;
  let examStatusBox = null;
  let examStatusColor = '';
  let enteringExam = false;
  let submitted = false;
  let advancing = false;
  let lastPage = '';
  let questions = [];
  const answeredPages = new Set();
  let examStartConfirmedButtons = new WeakSet();
  const examStartDialogStates = new WeakMap();
  let examSubmitConfirmedButtons = new WeakSet();
  let examAnswerReviewConfirmedButtons = new WeakSet();
  let examFeedbackReturnButtons = new WeakSet();
  let examSubmitSucceeded = false;
  const examInputAttempts = new WeakMap();
  const examXHRObserved = new WeakSet();
  let lastAdvanceAt = 0;
  let activeExamRoute = '';
  let examSessionId = 0;
  let examConfirmTimer = null;
  let examSubmitDelayTimer = null, examSubmitReadyAt = 0;
  let examFlowQueued = false;
  let examFlowLastState = '';
  let popupRecoveryObserverInstalled = false;
  const examFlowDiagnostic = { answerResponses: 0, loadedQuestions: 0, selectedOptions: 0, nextClicks: 0, submitClicks: 0, submitConfirms: 0, lastState: null };

  // 3.5：记录是否刚从考试页返回。
  let wasExamPage = false;

  // 3.6：课程列表状态测试。
  // 当前节若为“已学习”，自动向后寻找，直到遇到“学习中”或“未学习”。
  let courseStateChecking = false;

  // 3.8：直接控制右侧课程列表自身的 scrollTop。
  let courseScrollTimer = null;
  let courseScrollRounds = 0;
  let courseScanGeneration = 0;
  let courseVideoLoad = null;
  const COURSE_LOAD_TIMEOUT = 30000;
  const COURSE_LOAD_MAX_ATTEMPTS = 3;

  // 4.5：完整扫描课程列表后判断是否全部“已学习”。
  let courseScanSawRows = false;
  let courseScanFoundPending = false;
  let courseScanFoundExam = false;
  let courseCompletionNotified = false;

  // 4.6：点击“立即播放”后，不再直接播放页面当前 video。
  // 必须先扫描课程状态，确认是“学习中/未学习”后才允许播放。
  let startupCourseCheckPending = false;

  // 4.0：手动暂停整个自动测试流程。
  let manualPaused = false;

  // 4.2：完整合并“滑块弹窗调试 1.2”的状态变化检测。
  let sliderWasVisible = false;
  let sliderResumeTimer = null;

  // 4.3：统一管理异步动作，避免“暂停/滑块/切课/考试”互相抢状态。
  const pendingFlowTimers = new Set();
  let sliderRecoveryUntil = 0;
  let videoEndedAt = 0;
  let examEnterResetTimer = null;

  // 4.4：视频完成后进入“考试锁定”状态。
  // 在真正进入并完成考试之前，禁止课程扫描跳到下一节。
  let awaitingExamAfterVideo = false;
  let examWaitStartedAt = 0;
  let currentCourseRow = null;
  let currentCourseTitle = '';
  let playingCourseBindings = new WeakMap(); // 仅用于显示，独立于课程扫描/考试定位状态。
  let completedCourseDoneSince = 0;

  // 当前课身份跟随实际媒体源保存，不把页面显示标题当作完成凭证。
  let courseFlowBindings = new WeakMap();
  const courseEndDiagnostic = {
    rowRebinds: 0, unresolvedChecks: 0, prolongedWaits: 0,
    firstSnapshot: null, lastSnapshot: null, lastTransition: null,
    records: [], recordsDropped: 0
  };
  const courseEndLongWaitVideos = new WeakSet();
  let courseEndLastSignature = '', courseEndLastRecordAt = -Infinity;
  const progressReportHistory = { records: [], recordsDropped: 0, limit: 120 };

  // COURSE SCOPE START: chapter numbers are meaningful only inside one studyInterface course.
  function readCoursePageKey(hash = location.hash) {
    return /^#\/remoteProject\/studyInterface\/([^/?#]+)(?:[/?#]|$)/.exec(hash)?.[1] || '';
  }
  let activeCoursePageKey = readCoursePageKey();
  let courseScopeEpoch = 0;
  let courseChangePending = false;
  const COURSE_CHANGE_MESSAGE = '已离开或更换整门课程，旧课程状态已清除\n请等待新课程加载完成，再点击此状态重新识别';
  function syncCourseScope() {
    // A normal exam round-trip belongs to the existing course until a new study page is seen.
    if (isExamPage()) return false;
    const next = readCoursePageKey();
    if (next === activeCoursePageKey) return false;
    if (!activeCoursePageKey && next && wasExamPage && automationStarted) {
      const marker = readHenanAutomationResume();
      const age = Date.now() - marker?.at;
      if (marker && Number.isFinite(marker.at) && age >= 0 && age <= 24 * 60 * 60 * 1000 &&
          String(marker.projectId) === String(next)) {
        activeCoursePageKey = next;
        return false;
      }
    }
    clearHenanAutomationResume();
    const hadCourse = !!activeCoursePageKey || !!currentCourseRow || !!currentVideo || automationStarted;
    activeCoursePageKey = next;
    courseScopeEpoch++;
    invalidatePlaybackAttempts('整门课程身份变化');
    clearPendingFlowTimers();
    clearExamConfirmTimer();
    clearExamSubmitDelay();
    stopCourseScrollTest();
    if (courseVideoLoad) { courseVideoLoad.cancelled = true; courseVideoLoad.generation++; }
    courseVideoLoad = null;
    if (sliderResumeTimer !== null) clearTimeout(sliderResumeTimer);
    if (examEnterResetTimer !== null) clearTimeout(examEnterResetTimer);
    sliderResumeTimer = examEnterResetTimer = null;
    sliderRecoveryUntil = 0;
    sliderWasVisible = false;
    currentVideo = null;
    currentCourseRow = null;
    currentCourseTitle = '';
    courseFlowBindings = new WeakMap();
    playingCourseBindings = new WeakMap();
    awaitingExamAfterVideo = false;
    enteringExam = wasExamPage = false;
    videoEndedAt = examWaitStartedAt = completedCourseDoneSince = 0;
    startupCourseCheckPending = false;
    courseCompletionNotified = courseScanSawRows = courseScanFoundPending = courseScanFoundExam = false;
    courseEndLastSignature = ''; courseEndLastRecordAt = -Infinity;
    courseEndDiagnostic.firstSnapshot = courseEndDiagnostic.lastSnapshot = courseEndDiagnostic.lastTransition = null;
    submitted = advancing = false;
    examSubmitSucceeded = false;
    lastPage = ''; lastAdvanceAt = 0;
    questions = []; answeredPages.clear();
    examStartConfirmedButtons = new WeakSet(); examSubmitConfirmedButtons = new WeakSet();
    examAnswerReviewConfirmedButtons = new WeakSet();
    examFeedbackReturnButtons = new WeakSet();
    activeExamRoute = ''; examSessionId++;
    examFlowQueued = false; examFlowLastState = '';
    billingCandidate = billingPrefetch = billingJob = null;
    // Keep an in-flight HTTP request busy until its original finally block runs. Never retry it.
    courseChangePending = hadCourse;
    if (hadCourse) manualPaused = true;
    recordPlaybackDiagnostic('整门课程状态已重置', null, { courseScopeEpoch, requiresConfirmation: hadCourse });
    if (hadCourse) {
      showCourseStatus(COURSE_CHANGE_MESSAGE, '#e85d04');
      billingMessage('已切换课程；未自动发起查题。旧请求若仍在处理中，请等待其账务结果。');
    }
    syncBackgroundKeepalive('整门课程身份变化');
    return true;
  }
  // COURSE SCOPE END

  function courseStateLabelHiddenReason(node, rect) {
    if (rect && (rect.width <= 0 || rect.height <= 0)) return 'zero-size';
    for (let current = node; current; current = current.parentElement) {
      const prefix = current === node ? '' : 'ancestor-';
      if (current.hidden) return prefix + 'hidden-attribute';
      if (current.getAttribute?.('aria-hidden') === 'true') return prefix + 'aria-hidden';
      const style = window.getComputedStyle?.(current);
      if (style?.display === 'none') return prefix + 'display-none';
      if (style?.visibility === 'hidden' || style?.visibility === 'collapse') return prefix + 'visibility-hidden';
    }
    return '';
  }
  function courseRowRendered(row) {
    return !!row?.isConnected && !courseStateLabelHiddenReason(row, row.getBoundingClientRect?.());
  }
  function readCourseEndStateLabels(row) {
    const labels = [];
    for (const node of row?.querySelectorAll(STATUS_NODE_SELECTOR) || []) {
      const state = String(node.textContent || '').replace(/\s+/g, '');
      if (!STATUS_WORD_SET.has(state)) continue;
      const hiddenReason = courseStateLabelHiddenReason(node, node.getBoundingClientRect());
      labels.push({ state, visible: !hiddenReason, hiddenReason });
      if (labels.length >= 12) break;
    }
    return labels;
  }

  function courseIdentityKey(title) {
    return String(title || '').normalize('NFKC').replace(/\s+/g, '').slice(0, 200);
  }
  function getCourseSequence(row) {
    if (!row?.querySelectorAll) return null;
    const numbers = new Set();
    for (const node of row.querySelectorAll('span, div, em, i')) {
      const text = String(node.textContent || '').trim();
      if (/^[1-9]\d{0,3}$/.test(text)) numbers.add(Number(text));
      if (numbers.size > 1) return null;
    }
    return numbers.size === 1 ? [...numbers][0] : null;
  }
  function makeCourseFlowBinding(video, row) {
    const title = getCourseTitle(row);
    const lessonId = row?.closest?.('li[id]')?.id || '';
    return { source: diagnosticSource(video), row, lessonId, title, key: courseIdentityKey(title), sequence: getCourseSequence(row),
      courseKey: activeCoursePageKey, courseEpoch: courseScopeEpoch };
  }
  function rememberCourseFlowBinding(video, explicitRow = null) {
    if (syncCourseScope() || !activeCoursePageKey || courseChangePending) return;
    if (!video || video !== currentVideo || isExamPage() || manualPaused) return;
    const previous = courseFlowBindings.get(video), source = diagnosticSource(video);
    if (!explicitRow && previous?.source === source) return;
    if (!explicitRow && courseVideoLoad) return;
    const display = playingCourseBindings.get(video);
    const row = explicitRow || (display?.source === source && display.row?.isConnected ? display.row : null) ||
      (!previous && currentCourseRow?.isConnected ? currentCourseRow : null);
    if (!row) return;
    courseFlowBindings.set(video, makeCourseFlowBinding(video, row));
  }
  function resolveEndedCourseContext(video = currentVideo) {
    syncCourseScope();
    const originalRow = currentCourseRow, source = diagnosticSource(video);
    let binding = video && courseFlowBindings.get(video);
    const result = { row: null, state: '', bindingMode: 'missing-course-identity',
      expectedTitle: binding?.title || currentCourseTitle || '', expectedSequence: binding?.sequence ?? null,
      originalRowConnected: !!originalRow?.isConnected, originalRowRendered: courseRowRendered(originalRow),
      candidateCount: 0, rebound: false };
    if (!activeCoursePageKey || courseChangePending || !binding || binding.courseKey !== activeCoursePageKey ||
        binding.courseEpoch !== courseScopeEpoch) {
      result.bindingMode = 'course-identity-unconfirmed'; return result;
    }
    const matches = row => {
      if (!courseRowRendered(row)) return false;
      if (binding.lessonId) return row.id === binding.lessonId;
      const sequence = getCourseSequence(row);
      if (binding.sequence !== null && sequence !== null && binding.sequence !== sequence) return false;
      return binding.key ? courseIdentityKey(getCourseTitle(row)) === binding.key : row === binding.row;
    };
    if (binding?.source !== source) result.bindingMode = binding ? 'media-source-changed' : 'missing-course-identity';
    else if (!binding.lessonId && matches(originalRow)) {
      result.row = originalRow; result.bindingMode = 'original-row-matched'; result.candidateCount = 1;
    } else if (binding && (binding.lessonId || binding.key || binding.sequence !== null)) {
      const rows = binding.lessonId ? [...document.querySelectorAll('li#' + CSS.escape(binding.lessonId))] : findCourseRows();
      const candidates = rows.filter(matches);
      result.candidateCount = candidates.length;
      if (candidates.length === 1) { result.row = candidates[0]; result.bindingMode = binding.lessonId ? 'unique-lesson-id' : 'unique-title-match'; }
      else if (binding.lessonId && candidates.length > 1) result.bindingMode = 'ambiguous-lesson-id';
      else if (candidates.length > 1) {
        const selected = candidates.filter(row => row.matches?.(
          '[aria-current="true"], [aria-current="page"], [aria-selected="true"], .is-active'));
        if (selected.length === 1) { result.row = selected[0]; result.bindingMode = 'selected-matching-title'; }
        else result.bindingMode = 'ambiguous-course-title';
      } else result.bindingMode = 'course-row-not-found'; // Never guess by chapter number alone.
    }
    if (result.row) {
      result.state = getCourseState(result.row);
      if (result.row !== originalRow) {
        result.rebound = true; courseEndDiagnostic.rowRebinds++;
        currentCourseRow = result.row; currentCourseTitle = getCourseTitle(result.row);
        completedCourseDoneSince = 0;
        courseFlowBindings.set(video, { ...binding, row: result.row });
        recordPlaybackDiagnostic('当前课程节点重新定位', video, {
          bindingMode: result.bindingMode, expectedSequence: result.expectedSequence,
          originalRowConnected: result.originalRowConnected, originalRowRendered: result.originalRowRendered,
          candidateCount: result.candidateCount,
          resolvedCourseState: result.state
        });
      }
    }
    return result;
  }
  function observeEndedCourseContext(context, reason = '结束后复查') {
    const video = currentVideo;
    if (!video || (!video.ended && !videoEndedAt && !awaitingExamAfterVideo)) return;
    const now = diagnosticNow();
    const waitedMs = Math.max(0, Date.now() - (examWaitStartedAt || videoEndedAt || Date.now()));
    const actions = context.row ? [...context.row.querySelectorAll(ACTION_SELECTOR)]
      .filter(isExamButton).slice(0, 6).map(button => ({ label: textOf(button).slice(0, 80), enabled: isEnabled(button) })) : [];
    const snapshot = { time: new Date().toISOString(), reason,
      videoId: diagnosticVideoIds.get(video) || null, waitedMs,
      expectedTitle: context.expectedTitle.slice(0, 180), expectedSequence: context.expectedSequence,
      bindingMode: context.bindingMode, originalRowConnected: context.originalRowConnected,
      originalRowRendered: context.originalRowRendered,
      resolvedRowConnected: !!context.row?.isConnected, candidateCount: context.candidateCount,
      recognizedState: context.state, stateLabels: readCourseEndStateLabels(context.row), examButtons: actions,
      lastProgressResponseAt: progressReportDiagnostic.lastResponseAt,
      lastProgressResponse: progressReportHistory.records.at(-1) || null,
      manualPaused, anomalyGuard: anomalyDiagnostic.guardActive };
    courseEndDiagnostic.lastSnapshot = snapshot;
    if (!courseEndDiagnostic.firstSnapshot) courseEndDiagnostic.firstSnapshot = snapshot;
    if (!context.row) courseEndDiagnostic.unresolvedChecks++;
    const signature = JSON.stringify([snapshot.videoId, snapshot.bindingMode, snapshot.recognizedState,
      snapshot.expectedSequence, snapshot.originalRowConnected, snapshot.resolvedRowConnected,
      snapshot.originalRowRendered, snapshot.candidateCount, snapshot.stateLabels, snapshot.examButtons,
      snapshot.lastProgressResponseAt]);
    const changed = signature !== courseEndLastSignature;
    const prolonged = waitedMs >= 60000 && !courseEndLongWaitVideos.has(video);
    if (prolonged) { courseEndLongWaitVideos.add(video); courseEndDiagnostic.prolongedWaits++; }
    if (changed || prolonged || now - courseEndLastRecordAt >= 30000) {
      courseEndDiagnostic.records.push(snapshot);
      if (courseEndDiagnostic.records.length > 120) {
        courseEndDiagnostic.records.shift(); courseEndDiagnostic.recordsDropped++;
      }
      courseEndLastRecordAt = now;
    }
    if (changed || prolonged) recordPlaybackDiagnostic(prolonged ? '视频结束等待超时诊断' : '视频结束状态诊断', video, snapshot);
    courseEndLastSignature = signature;
  }


  // 保留播放诊断，核对零音量下是否发生真实暂停。
  const playbackDiagnosticRecords = [];
  // 关键记录独立保留；普通采样达到2000条后仍能查看最近200条关键事件。
  const criticalDiagnosticRecords = [];
  const criticalDiagnosticTypes = new Set([
    '视频进度写入', 'timeupdate进度变化', 'video.ratechange', 'video.waiting',
    'video.stalled', 'video.error', 'video.emptied', 'pause调用',
    '暂停相关弹窗变化', '页面freeze', '页面resume', '页面pagehide',
    '页面pageshow缓存恢复', '本节加载重试用尽', '本节已就绪但播放重试用尽',
    '课程恢复失败', '本节加载播放失败', '异常警告自动暂停',
    'video.enterpictureinpicture', 'video.leavepictureinpicture', 'fullscreenchange',
    '异常暂停继续被拒绝', '人工确认异常后继续', '保活冻结组合快照', '保活资格变化', 'video.ended',
    '当前课程节点重新定位', '视频结束状态诊断', '视频结束等待超时诊断', '本节结束推进', '结束后进入考试'
  ]);
  const recentForwardSeeks = new WeakMap();
  const anomalyDiagnostic = {
    guardActive: false, guardReason: '', guardAt: null, guardTriggers: 0,
    acknowledgements: 0, lastAcknowledgedAt: null,
    forwardSeekCalls: 0, fragmentRecoverySeeks: 0, progressRollbacks: 0,
    warningAppearances: 0, restrictionAppearances: 0,
    ordinaryRecordsDropped: 0, criticalRecordsDropped: 0,
    criticalRecordLimit: 200, lastForwardSeek: null, lastWarningAt: null
  };
  const diagnosticVideoIds = new WeakMap();
  let nextDiagnosticVideoId = 1;
  const diagnosticSamples = new WeakMap();
  const diagnosticTimeupdates = new WeakMap();
  const diagnosticPauseCalls = new WeakMap();
  const playbackPauseDiagnostic = { events: 0, endedEvents: 0, recentForwardedPauseCalls: 0,
    noRecentForwardedPauseCalls: 0, lastAt: null, lastObservedCallAgeMs: null };
  const diagnosticSeekCalls = new WeakMap();
  const diagnosticHookStatus = { currentTime: false, fastSeek: false };
  let diagnosticPopupSignature = '';
  let diagnosticPopupLastState = null;
  let diagnosticLifecycleFreezeAt = null;

  // 5.5.25：只协调恢复后的检查；不会试图在 Frozen 状态运行页面 JS。
  // 不恢复过期的计时器、不模拟时长/进度，不将冻结自动解释成课程完成。
  const LIFECYCLE_CHECKPOINT_KEY = 'course-helper-lifecycle-v1';
  const lifecycleDiagnostic = {
    freezeCount: 0, resumeCount: 0, longTickCount: 0,
    lastTickGapMs: null, maxTickGapMs: 0,
    lastRecoveryReason: '', lastRecoveryAt: null,
    lastFreezeAt: null, lastResumeAt: null,
    wasDiscarded: !!document.wasDiscarded, lastCheckpoint: null
  };
  let lifecycleRecheckQueued = false;
  let lifecycleRecheckLastAt = -Infinity;
  let lifecycleRecheckNeedsCourseScan = false;

  function saveLifecycleCheckpoint(reason) {
    const checkpoint = {
      version: '5.5.38', reason, at: Date.now(),
      automationStarted: !!automationStarted, manualPaused: !!manualPaused,
      routeType: isExamPage() ? 'exam' : 'course',
      videoPlaying: !!currentVideo && !currentVideo.paused && !currentVideo.ended
    };
    lifecycleDiagnostic.lastCheckpoint = checkpoint; // 诊断快照；不会据此恢复旧课或模拟进度。
    try { sessionStorage.setItem(LIFECYCLE_CHECKPOINT_KEY, JSON.stringify(checkpoint)); }
    catch (error) { lifecycleDiagnostic.checkpointError = String(error); }
  }

  try {
    const saved = sessionStorage.getItem(LIFECYCLE_CHECKPOINT_KEY);
    if (saved) {
      const checkpoint = JSON.parse(saved);
      if (['5.5.25', '5.5.26', '5.5.27', '5.5.28', '5.5.29', '5.5.30', '5.5.31', '5.5.32', '5.5.33', '5.5.34', '5.5.35', '5.5.36', '5.5.37', '5.5.38'].includes(checkpoint?.version)) lifecycleDiagnostic.lastCheckpoint = checkpoint;
    }
  } catch (error) { lifecycleDiagnostic.checkpointError = String(error); }

  // 唯一的恢复协调入口。仅重用已有扫描/考试逻辑，避免创建第二套状态机。
  function scheduleLifecycleRecheck(reason, courseScanAlreadyDone = false) {
    if (manualPaused || (!automationStarted && !isExamPage())) return;
    if (lifecycleRecheckQueued) {
      lifecycleRecheckNeedsCourseScan ||= !courseScanAlreadyDone;
      return;
    }
    const now = diagnosticNow();
    // visibilitychange/focus/resume/pageshow 可能在同一秒密集出现。
    if (now - lifecycleRecheckLastAt < 750) return;
    lifecycleRecheckQueued = true;
    lifecycleRecheckNeedsCourseScan = !courseScanAlreadyDone;
    Promise.resolve().then(() => {
      lifecycleRecheckQueued = false;
      const needsScan = lifecycleRecheckNeedsCourseScan;
      lifecycleRecheckNeedsCourseScan = false;
      lifecycleRecheckLastAt = diagnosticNow();
      if (manualPaused || (!automationStarted && !isExamPage())) return;
      lifecycleDiagnostic.lastRecoveryReason = reason;
      lifecycleDiagnostic.lastRecoveryAt = new Date().toISOString();
      try {
        if (isExamPage()) {
          syncExamSession();
          requestExamFlow('生命周期恢复：' + reason);
        } else {
          // 扫描逻辑自身保持“先当前课程、再结束/考试、最后列表”的优先级。
          if (needsScan) scanCoursePage();
          const video = currentVideo;
          if (video?.paused && continuableVideos.has(video)) {
            backgroundPausedVideos.add(video);
            // 只交给现有恢复机制判断，不直接 video.play()。
            recoverBackgroundVideo(video);
          }
        }
      } catch (error) {
        recordPlaybackDiagnostic('生命周期恢复复查异常', currentVideo, {
          recoveryReason: reason, error: String(error)
        });
      }
    });
  }

  const diagnosticNow = () => typeof performance !== 'undefined' ? performance.now() : Date.now();
  const diagnosticSource = video => video?.currentSrc || video?.getAttribute?.('src') || '';

  // 5.5.38：播放协调与独立诊断。每个video/媒体代次只有一个未完成请求。
  const PLAY_REQUEST_TIMEOUT_MS = 30000;
  const playbackMediaStates = new WeakMap();
  const activePlaybackAttempts = new Set();
  let playbackFlowEpoch = 0, nextPlaybackSourceId = 1, nextPlaybackAttemptId = 1, nextPlaybackPauseId = 1;
  const playbackAttemptDiagnostic = {
    schemaVersion: 1, attempts: 0, coalesced: 0, fulfilled: 0, rejected: 0, cancelled: 0, timedOut: 0,
    pauseCounts: {}, attemptErrorCounts: {}, attemptsDropped: 0, pausesDropped: 0, sourcesDropped: 0,
    firstFailure: null, firstPauses: [], recentAttempts: [], recentPauses: [], sources: [],
    limits: { attempts: 160, pauses: 240, firstPauses: 20, sources: 80 },
    attribution: '错误文本为明确证据；近时调用、freeze和人工状态仅表示关联；其余保留unknown。',
    mediaMeasurement: '仅累计相邻后台观测中无seek且间隔≤6秒的合理媒体增量；不是全部实际播放时长。'
  };
  let playbackLastVisibilityAt = null, playbackLastTrustedFreezeAt = null;

  function boundedPlaybackPush(list, value, limit, droppedKey) {
    list.push(value);
    if (list.length > limit) { list.shift(); playbackAttemptDiagnostic[droppedKey]++; }
  }
  function playbackContext(video, state) {
    const binding = courseFlowBindings.get(video);
    return { at: diagnosticNow(), time: new Date().toISOString(), videoId: diagnosticVideoIds.get(video) || null,
      sourceId: state.id, sourceGeneration: state.generation, flowEpoch: playbackFlowEpoch,
      realVisibility: realDocumentVisibility(), readyState: video.readyState, networkState: video.networkState,
      currentTime: video.currentTime, paused: video.paused, ended: video.ended,
      muted: video.muted, volume: video.volume, connected: !!video.isConnected,
      manualPaused, anomalyGuard: anomalyDiagnostic.guardActive, inExam: isExamPage(), enteringExam,
      pageHiddenByNavigation: backgroundPageHidden, sliderPending: sliderRecoveryPending(),
      courseTitle: (binding?.source === state.source ? binding.title : currentCourseTitle || '').slice(0, 180),
      courseSequence: binding?.source === state.source ? binding.sequence : null,
      sinceVisibilityMs: playbackLastVisibilityAt === null ? null : diagnosticNow() - playbackLastVisibilityAt };
  }
  function playbackMediaState(video, forceNew = false) {
    let state = playbackMediaStates.get(video);
    const source = diagnosticSource(video);
    if (!state || state.source !== source || forceNew) {
      const old = state;
      const summary = { sourceId: nextPlaybackSourceId++, videoId: diagnosticVideoIds.get(video) || null,
        sourceGeneration: (old?.generation || 0) + 1, attempts: 0, pauses: 0,
        observedBackgroundMediaSeconds: 0, measuredIntervals: 0, excludedIntervals: 0,
        startedAt: new Date().toISOString() };
      state = { id: summary.sourceId, generation: summary.sourceGeneration, source, summary,
        pending: null, lastAttempt: null, lastPause: null, sample: null };
      playbackMediaStates.set(video, state);
      backgroundPlayPending.delete(video); backgroundLastAttempt.delete(video);
      boundedPlaybackPush(playbackAttemptDiagnostic.sources, summary, 80, 'sourcesDropped');
      if (old?.pending) old.pending.cancel('媒体源代次变化');
    }
    state.summary.videoId = diagnosticVideoIds.get(video) || state.summary.videoId;
    return state;
  }
  function playbackCancellation(message) {
    const error = new Error(message); error.name = 'CoursePlayCancelledError'; return error;
  }
  function invalidatePlaybackAttempts(reason) {
    playbackFlowEpoch++;
    for (const token of [...activePlaybackAttempts]) token.cancel(reason);
    if (currentVideo) {
      backgroundPlayPending.delete(currentVideo); backgroundLastAttempt.delete(currentVideo);
      courseVolumeUISync.get(currentVideo)?.cancel?.();
    }
  }
  function playbackErrorKind(error) {
    const message = String(error?.message || error || '');
    if (/video-only background media was paused to save power|autoplaying background media was paused to save power/i.test(message)) return 'explicit-power-saving-error';
    if (/containing page was frozen/i.test(message)) return 'explicit-freeze-error';
    if (error?.name === 'CoursePlayCancelledError') return 'cancelled';
    if (error?.name === 'CoursePlayTimeoutError') return 'timeout';
    return 'other-play-error';
  }
  function setPlaybackPauseCategory(record, category, evidence) {
    const counts = playbackAttemptDiagnostic.pauseCounts;
    if (record.category) counts[record.category] = Math.max(0, (counts[record.category] || 0) - 1);
    record.category = category; record.evidence = evidence;
    counts[category] = (counts[category] || 0) + 1;
  }
  function observePlaybackEvent(video, name) {
    if (!diagnosticVideoIds.has(video)) diagnosticVideoIds.set(video, nextDiagnosticVideoId++);
    const state = playbackMediaState(video, name === 'emptied' || name === 'loadstart');
    const now = diagnosticNow(), token = state.lastAttempt;
    if (name === 'pause') {
      const call = diagnosticPauseCalls.get(video);
      const recentCall = call && !call.blocked && call.mediaSource === state.source &&
        call.mediaGeneration === state.generation && now - call.at >= 0 && now - call.at <= 1000;
      const linked = token && now >= token.record.at &&
        (state.pending === token || now - (token.record.finishedAtMs ?? token.record.at) <= 1000);
      const previous = state.lastPause;
      if (previous?.playingAtMs != null) previous.repausedAfterPlayingMs = Math.max(0, now - previous.playingAtMs);
      const record = { pauseId: nextPlaybackPauseId++, ...playbackContext(video, state),
        attemptId: linked ? token.record.attemptId : null,
        nearPauseCall: recentCall ? { ageMs: now - call.at, source: call.source } : null,
        nearFreezeMs: playbackLastTrustedFreezeAt === null ? null : now - playbackLastTrustedFreezeAt,
        playAfterMs: null, playingAfterMs: null, repausedAfterPlayingMs: null };
      let category = video.ended ? 'ended' : manualPaused ? 'manual-or-guard-stop' :
        recentCall ? 'near-forwarded-pause-call' : record.nearFreezeMs !== null &&
        record.nearFreezeMs >= 0 && record.nearFreezeMs <= 1000 ? 'near-trusted-freeze' : 'unknown';
      if (!video.ended && linked && !token.record.errorPauseId && /^explicit-/.test(token.record.errorKind || '')) {
        category = token.record.errorKind; token.record.errorPauseId = record.pauseId;
      }
      setPlaybackPauseCategory(record, category, /^explicit-/.test(category) ? '同源近时play错误文本' : '事件发生时状态及近时关联');
      state.lastPause = record; state.summary.pauses++;
      if (playbackAttemptDiagnostic.firstPauses.length < 20) playbackAttemptDiagnostic.firstPauses.push(record);
      boundedPlaybackPush(playbackAttemptDiagnostic.recentPauses, record, 240, 'pausesDropped');
    } else if (name === 'play' || name === 'playing') {
      const pause = state.lastPause;
      if (pause) {
        if (name === 'play' && pause.playAfterMs === null) pause.playAfterMs = Math.max(0, now - pause.at);
        if (name === 'playing' && pause.playingAfterMs === null) {
          pause.playingAfterMs = Math.max(0, now - pause.at); pause.playingAtMs = now;
        }
      }
      if (token) {
        const key = name === 'play' ? 'playEventAtMs' : 'playingEventAtMs';
        if (token.record[key] == null) token.record[key] = now;
      }
    }
    if (name === 'timeupdate' || name === 'pause' || name === 'playing' || name === 'seeking' || name === 'seeked') {
      const prev = state.sample, media = video.currentTime, hidden = realDocumentHidden();
      if (prev) {
        const elapsed = (now - prev.at) / 1000, delta = media - prev.media;
        if (prev.hidden && hidden && !prev.seeking && !video.seeking && name !== 'seeking' &&
            elapsed > 0 && elapsed <= 6 && delta >= 0 && delta <= elapsed * Math.max(1, video.playbackRate || 1) + 0.5) {
          state.summary.observedBackgroundMediaSeconds += delta; state.summary.measuredIntervals++;
        } else state.summary.excludedIntervals++;
      }
      state.sample = { at: now, media, hidden, seeking: !!video.seeking || name === 'seeking' };
    }
  }

  // 正式版配置固定，不受旧实验配置或localStorage开关影响。
  const KEEPALIVE_CONFIG = Object.freeze({ title: true, webRTC: true });
  const KEEPALIVE_RUN_KEY = 'course-helper-rtc-title-run-v1';
  const keepaliveRun = {
    id: 'KA-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),
    startedAt: new Date().toISOString(), profile: 'rtc_title', label: 'RTC＋标题交替正式版',
    config: { ...KEEPALIVE_CONFIG }, previousRun: null, checkpointError: null
  };
  try {
    const raw = sessionStorage.getItem(KEEPALIVE_RUN_KEY);
    if (raw && raw.length <= 60000) {
      const saved = JSON.parse(raw);
      if (['5.5.37', '5.5.38'].includes(saved?.version) && typeof saved.runId === 'string') keepaliveRun.previousRun = saved;
    }
  } catch (error) { keepaliveRun.checkpointError = String(error?.name || 'StorageError'); }

  // 标题独立交替，与RTC共用后台流程资格。
  const BACKGROUND_TITLE_INTERVAL_MS = 1300;
  const backgroundTitleDiagnostic = {
    enabled: KEEPALIVE_CONFIG.title, titleUpdates: 0,
    titleIntervalMs: BACKGROUND_TITLE_INTERVAL_MS, lastTitleUpdateAt: null,
    lastTitleTickGapMs: null, maxTitleTickGapMs: 0
  };
  let backgroundPageHidden = false;
  let backgroundTitleBase = null, backgroundTitleOwned = null;
  let backgroundTitleTimer = null, backgroundTitleFlip = false, backgroundTitleTickAt = null;

  function backgroundEffectsShouldRun() {
    // 同一资格入口覆盖切课、等待扫描、考试返回等暂时没有视频的阶段。
    return antiFreezeBackgroundEligible();
  }

  function updateBackgroundTitle() {
    // 标题仅受自身配置和流程资格控制。
    if (KEEPALIVE_CONFIG.title && backgroundEffectsShouldRun()) {
      if (backgroundTitleTimer !== null) return; // 密集可见性、路由和主调度事件不重复创建。
      backgroundTitleBase = document.title || '';
      backgroundTitleOwned = null;
      backgroundTitleFlip = false;
      backgroundTitleTickAt = diagnosticNow();
      const timer = setInterval(() => {
        // 已清理但排队中的旧回调不得干扰下一次后台测试。
        if (backgroundTitleTimer !== timer) return;
        if (!KEEPALIVE_CONFIG.title || !backgroundEffectsShouldRun()) {
          updateBackgroundTitle(); return;
        }
        const now = diagnosticNow(), gap = Math.max(0, now - backgroundTitleTickAt);
        backgroundTitleTickAt = now;
        backgroundTitleDiagnostic.lastTitleTickGapMs = gap;
        backgroundTitleDiagnostic.maxTitleTickGapMs = Math.max(backgroundTitleDiagnostic.maxTitleTickGapMs, gap);
        // SPA切课若自行设置了新标题，保存它，以便返回前台时恢复。
        if (document.title !== (backgroundTitleOwned ?? backgroundTitleBase)) backgroundTitleBase = document.title || '';
        backgroundTitleOwned = backgroundTitleFlip ? '🙈挂机中' : '🙉挂机中';
        backgroundTitleFlip = !backgroundTitleFlip;
        document.title = backgroundTitleOwned;
        backgroundTitleDiagnostic.titleUpdates++;
        backgroundTitleDiagnostic.lastTitleUpdateAt = new Date().toISOString();
      }, BACKGROUND_TITLE_INTERVAL_MS);
      backgroundTitleTimer = timer;
      return;
    }
    if (backgroundTitleTimer !== null) {
      clearInterval(backgroundTitleTimer);
      backgroundTitleTimer = null;
    }
    backgroundTitleTickAt = null;
    if (backgroundTitleBase !== null) {
      // 页面路由若已自行更改标题，不能再用旧标题覆盖它。
      if (document.title === backgroundTitleOwned) {
        document.title = backgroundTitleBase;
        backgroundTitleDiagnostic.titleUpdates++;
      }
      backgroundTitleBase = backgroundTitleOwned = null;
    }
  }

  function syncBackgroundKeepalive(reason) {
    syncAntiFreezeModules(reason);
    updateBackgroundTitle();
  }

  const ANTI_FREEZE_OPTIONS = Object.freeze({ webRTC: KEEPALIVE_CONFIG.webRTC });
  const RTC_CONNECT_TIMEOUT_MS = 12000;
  const RTC_DISCONNECTED_GRACE_MS = 10000;
  const RTC_RETRY_BASE_MS = 2000, RTC_RETRY_MAX_MS = 30000;
  const antiFreezeModules = Object.fromEntries(Object.entries(ANTI_FREEZE_OPTIONS).map(([name, enabled]) =>
    [name, { enabled, supported: null, active: false, pending: false, starts: 0, stops: 0,
      failures: 0, attempts: 0, consecutiveFailures: 0, nextRetryAt: 0, reconnects: 0,
      lastError: null, lastAttemptAt: 0, status: '尚未尝试' }]));
  const antiFreezeDiagnostic = {
    version: '5.5.38', mode: 'fixed-rtc-title', runId: keepaliveRun.id,
    profile: keepaliveRun.profile, fullConfig: { ...KEEPALIVE_CONFIG }, options: { ...ANTI_FREEZE_OPTIONS },
    attribution: 'RTC依据本机短时对照结果保留；标题作为辅助，长期防冻结效果仍需验证',
    browserFrozen: '通过真实freeze/resume事件观测', browserSettingsReadable: false,
    freezePreventionVerified: false,
    confirmedFreezeEvents: [], confirmedFreezeEventsDropped: 0, confirmedFrozenMs: 0,
    activeBackgroundFreezeCount: 0, outsideActiveBackgroundFreezeCount: 0,
    scopes: { title: '后台1300ms交替标题，作用仍未单独证实',
      webRTC: '本页两端开放数据通道；断线限频重连，无外部STUN/TURN服务器' },
    rtcPolicy: { connectTimeoutMs: RTC_CONNECT_TIMEOUT_MS, disconnectedGraceMs: RTC_DISCONNECTED_GRACE_MS,
      retryBaseMs: RTC_RETRY_BASE_MS, retryMaxMs: RTC_RETRY_MAX_MS },
    maintenanceRuns: 0, maintenanceCoalesced: 0,
    events: [], eventsDropped: 0, windows: [], windowsDropped: 0,
    checkpointError: null, previousCheckpoint: null
  };
  const ANTI_FREEZE_CHECKPOINT_KEY = 'course-helper-rtc-title-checkpoint-v1';
  let antiFreezeWindow = null, antiFreezeNextWindowId = 0;
  let antiFreezePendingFreeze = null, antiFreezeLastPersistAt = -Infinity;
  let antiFreezeRTC = null;
  let antiFreezeLastEffectiveTickAt = -Infinity;

  function hasActiveBackgroundAutomationStage() {
    // currentVideo=null是正常切课中间态，不等于整个流程停止。
    return isExamPage() || enteringExam || !!courseVideoLoad || !!currentVideo?.isConnected ||
      startupCourseCheckPending || courseStateChecking || !!courseScrollTimer ||
      awaitingExamAfterVideo || !!videoEndedAt || wasExamPage;
  }
  function antiFreezeFlowEligible() {
    return !backgroundPageHidden && automationStarted &&
      !manualPaused && !anomalyDiagnostic.guardActive && !courseCompletionNotified &&
      hasActiveBackgroundAutomationStage();
  }
  function readBackgroundEligibilityState() {
    const stage = isExamPage() ? 'exam' : enteringExam ? 'entering-exam' :
      courseVideoLoad ? 'loading-course' : startupCourseCheckPending ? 'selecting-next-course' :
      courseStateChecking || courseScrollTimer ? 'scanning-courses' :
      awaitingExamAfterVideo || videoEndedAt ? 'waiting-after-ended' :
      wasExamPage ? 'returning-from-exam' : currentVideo?.isConnected ? 'current-video' : 'no-active-stage';
    const stopReason = backgroundPageHidden ? 'pagehide' : !automationStarted ? 'not-started' :
      manualPaused ? 'manual-or-overall-pause' : anomalyDiagnostic.guardActive ? 'anomaly-guard' :
      courseCompletionNotified ? 'all-courses-complete' : !hasActiveBackgroundAutomationStage() ? 'no-active-stage' : null;
    return { eligible: stopReason === null, stage, stopReason, realHidden: realDocumentHidden(),
      automationStarted, manualPaused, anomalyGuard: anomalyDiagnostic.guardActive,
      pageHiddenByNavigation: backgroundPageHidden, allCoursesComplete: courseCompletionNotified,
      currentVideoConnected: !!currentVideo?.isConnected,
      startupCourseCheckPending, courseStateChecking, courseScrollActive: !!courseScrollTimer,
      courseLoading: !!courseVideoLoad, enteringExam, awaitingExamAfterVideo,
      videoEndedPending: !!videoEndedAt, returningFromExam: wasExamPage };
  }
  let backgroundEligibilitySignature = '';
  function recordBackgroundEligibilityChange(reason) {
    const flow = readBackgroundEligibilityState(), signature = JSON.stringify(flow);
    if (signature === backgroundEligibilitySignature) return;
    backgroundEligibilitySignature = signature;
    antiFreezeEvent('eligibility', 'changed', { reason, flow });
    recordPlaybackDiagnostic('保活资格变化', currentVideo, { eligibility: flow, eligibilityReason: reason });
  }
  function antiFreezeBackgroundEligible() { return antiFreezeFlowEligible() && realDocumentHidden(); }
  function antiFreezeError(error) {
    // 不导出SDP、ICE地址、URL或浏览器扩展标识；只保留受控长度的错误名称和说明。
    return String(error?.name || 'Error') + ': ' + String(error?.message || error || 'unknown')
      .replace(/(?:https?|chrome-extension):\/\/\S+/g, '[address]').slice(0, 180);
  }
  function antiFreezeSnapshot() {
    return {
      background: realDocumentHidden(), eligible: antiFreezeFlowEligible(),
      eligibility: readBackgroundEligibilityState(),
      websiteVisibilityProtected: protectCourseVisibility(),
      titleTimer: backgroundTitleTimer !== null,
      rtcConnectionStates: antiFreezeRTC ? [antiFreezeRTC.a?.connectionState || 'absent', antiFreezeRTC.b?.connectionState || 'absent'] : [],
      rtcDisconnectedAgeMs: antiFreezeRTC?.disconnectedAt == null ? null : Math.max(0, Date.now() - antiFreezeRTC.disconnectedAt),
      rtcRetryInMs: Math.max(0, antiFreezeModules.webRTC.nextRetryAt - Date.now()),
      rtcChannelStates: antiFreezeRTC ? [antiFreezeRTC.channelA?.readyState || 'absent', antiFreezeRTC.channelB?.readyState || 'absent'] : [],
      rtcOpen: !!antiFreezeRTC && antiFreezeRTC.channelA?.readyState === 'open' && antiFreezeRTC.channelB?.readyState === 'open',
      modules: Object.fromEntries(Object.entries(antiFreezeModules).map(([name, m]) =>
        [name, { enabled: m.enabled, supported: m.supported, active: m.active, pending: m.pending, status: m.status }]))
    };
  }
  function antiFreezeEvent(module, action, detail = {}) {
    const event = { time: new Date().toISOString(), monotonicMs: diagnosticNow(),
      module, action, runId: keepaliveRun.id, profile: keepaliveRun.profile,
      windowId: antiFreezeWindow?.id || null, ...detail };
    antiFreezeDiagnostic.events.push(event);
    if (antiFreezeDiagnostic.events.length > 300) {
      antiFreezeDiagnostic.events.shift(); antiFreezeDiagnostic.eventsDropped++;
    }
  }
  function antiFreezeSetState(name, status, active = false, pending = false) {
    const m = antiFreezeModules[name];
    if (m.status === status && m.active === active && m.pending === pending) return;
    if (!m.active && active) m.starts++;
    if (m.active && !active) m.stops++;
    m.status = status; m.active = active; m.pending = pending;
    antiFreezeEvent(name, status, { active, pending });
  }
  function antiFreezeFail(name, error) {
    const m = antiFreezeModules[name]; m.failures++; m.lastError = antiFreezeError(error);
    antiFreezeSetState(name, '失败或被拒绝');
    antiFreezeEvent(name, 'error', { error: m.lastError });
  }
  function persistAntiFreezeCheckpoint(reason, force = false) {
    const now = diagnosticNow();
    if (!force && now - antiFreezeLastPersistAt < 30000) return;
    antiFreezeLastPersistAt = now;
    try {
      const w = antiFreezeWindow || antiFreezeDiagnostic.windows.at(-1);
      const summary = w ? { id: w.id, startedAt: w.startedAt, endAt: w.endAt,
        endReason: w.endReason, wallElapsedMs: w.wallElapsedMs, freezes: w.freezes,
        confirmedFrozenMs: w.confirmedFrozenMs, startMediaTime: w.startMediaTime,
        endMediaTime: w.endMediaTime, mediaDeltaComparable: w.mediaDeltaComparable,
        reportRequestsDelta: w.reportRequestsDelta, freezeSnapshots: w.freezeSnapshots.slice(-2),
        combinations: w.combinations.slice(-2) } : null;
      sessionStorage.setItem(ANTI_FREEZE_CHECKPOINT_KEY, JSON.stringify({ version: '5.5.38', runId: keepaliveRun.id, profile: keepaliveRun.profile,
        at: new Date().toISOString(), reason, window: summary,
        snapshot: antiFreezeSnapshot(), recentEvents: antiFreezeDiagnostic.events.slice(-12) }));
    } catch (error) { antiFreezeDiagnostic.checkpointError = antiFreezeError(error); }
  }
  try {
    const saved = sessionStorage.getItem(ANTI_FREEZE_CHECKPOINT_KEY);
    if (saved && saved.length <= 25000) {
      const parsed = JSON.parse(saved);
      if (['5.5.37', '5.5.38'].includes(parsed?.version)) antiFreezeDiagnostic.previousCheckpoint = parsed;
    }
  } catch (error) { antiFreezeDiagnostic.checkpointError = antiFreezeError(error); }

  function syncAntiFreezeWindow(reason) {
    if (antiFreezeBackgroundEligible() && !antiFreezeWindow) {
      antiFreezeModules.webRTC.consecutiveFailures = 0;
      antiFreezeModules.webRTC.nextRetryAt = 0;
      antiFreezeModules.webRTC.openedInWindow = false;
      antiFreezeWindow = { id: ++antiFreezeNextWindowId, startedAt: new Date().toISOString(),
        startWallMs: Date.now(), endAt: null, endReason: null, wallElapsedMs: 0,
        startVideoId: currentVideo ? diagnosticVideoIds.get(currentVideo) || null : null,
        startMediaTime: currentVideo?.currentTime ?? null, endMediaTime: null,
        startReports: progressReportDiagnostic.requests, reportRequestsDelta: 0,
        freezes: 0, confirmedFrozenMs: 0, freezeSnapshots: [],
        combinations: [], combinationChangesDropped: 0, lastCombination: '' };
      initializeKeepaliveWindow(antiFreezeWindow);
      antiFreezeDiagnostic.windows.push(antiFreezeWindow);
      if (antiFreezeDiagnostic.windows.length > 40) {
        antiFreezeDiagnostic.windows.shift(); antiFreezeDiagnostic.windowsDropped++;
      }
      antiFreezeEvent('combined', 'background-start', { snapshot: antiFreezeSnapshot() });
    } else if (!antiFreezeBackgroundEligible() && antiFreezeWindow) {
      antiFreezeWindow.endAt = new Date().toISOString(); antiFreezeWindow.endReason = reason;
      updateAntiFreezeWindow();
      observeKeepaliveWindow(antiFreezeWindow, antiFreezeSnapshot(), true);
      persistKeepaliveRound(reason, true);
      antiFreezeEvent('combined', 'background-end', { snapshot: antiFreezeSnapshot() });
      antiFreezeWindow = null;
      persistAntiFreezeCheckpoint(reason, true);
    }
    updateAntiFreezeWindow();
  }
  function updateAntiFreezeWindow() {
    const w = antiFreezeWindow;
    if (!w) return;
    w.wallElapsedMs = Math.max(0, Date.now() - w.startWallMs);
    if (currentVideo) {
      w.lastObservedMediaTime = currentVideo.currentTime;
      w.lastObservedVideoId = diagnosticVideoIds.get(currentVideo) || null;
    }
    // 视频在切课时清空，保留最后实际观测值，不把null当作已播放进度。
    w.endMediaTime = currentVideo?.currentTime ?? w.lastObservedMediaTime ?? null;
    w.endVideoId = currentVideo ? diagnosticVideoIds.get(currentVideo) || null : w.lastObservedVideoId ?? null;
    w.endMediaMeasurement = currentVideo ? 'current-video' : 'last-observed-before-clear';
    w.mediaDeltaComparable = w.startVideoId !== null && w.startVideoId === w.endVideoId;
    w.reportRequestsDelta = Math.max(0, progressReportDiagnostic.requests - w.startReports);
    const snapshot = antiFreezeSnapshot();
    const combination = JSON.stringify([snapshot.titleTimer, snapshot.rtcOpen]);
    if (combination !== w.lastCombination) {
      w.lastCombination = combination;
      w.combinations.push({ at: new Date().toISOString(), elapsedMs: w.wallElapsedMs, snapshot });
      if (w.combinations.length > 60) { w.combinations.shift(); w.combinationChangesDropped++; }
    }
  }

  function stopAntiFreezeRTC(reason = '清理') {
    const rtc = antiFreezeRTC; antiFreezeRTC = null;
    if (rtc) {
      clearTimeout(rtc.timeout);
      try { rtc.channelA?.close(); } catch (_) {}
      try { rtc.channelB?.close(); } catch (_) {}
      try { rtc.a?.close(); } catch (_) {}
      try { rtc.b?.close(); } catch (_) {}
    }
    if (rtc || antiFreezeModules.webRTC.pending) antiFreezeSetState('webRTC', '停止:' + reason);
  }
  function startAntiFreezeRTC() {
    const m = antiFreezeModules.webRTC;
    if (!m.enabled || !antiFreezeBackgroundEligible()) return;
    if (antiFreezeRTC) {
      const rtc = antiFreezeRTC;
      if (rtc.disconnectedAt !== null && Date.now() - rtc.disconnectedAt >= RTC_DISCONNECTED_GRACE_MS) {
        rtc.fail(new Error('本地连接disconnected超过10秒'));
      }
      return;
    }
    if (Date.now() < m.nextRetryAt) return;
    m.supported = typeof window.RTCPeerConnection === 'function';
    if (!m.supported) { antiFreezeSetState('webRTC', '浏览器不支持'); return; }
    m.attempts++; m.lastAttemptAt = Date.now();
    const rtc = { a: null, b: null, channelA: null, channelB: null, timeout: null,
      startedWallAt: Date.now(), disconnectedAt: null, opened: false,
      queues: [[], []], chains: [Promise.resolve(), Promise.resolve()] };
    antiFreezeRTC = rtc;
    const valid = () => antiFreezeRTC === rtc && antiFreezeBackgroundEligible();
    const fail = error => {
      if (antiFreezeRTC !== rtc) return;
      stopAntiFreezeRTC('连接失败'); antiFreezeFail('webRTC', error);
      m.consecutiveFailures++;
      const delayMs = Math.min(RTC_RETRY_MAX_MS,
        RTC_RETRY_BASE_MS * 2 ** Math.min(4, m.consecutiveFailures - 1));
      m.nextRetryAt = Date.now() + delayMs;
      antiFreezeEvent('webRTC', 'scheduled-reconnect', { delayMs,
        consecutiveFailures: m.consecutiveFailures, nextRetryAt: m.nextRetryAt });
    };
    rtc.fail = fail;
    const candidate = (index, value) => {
      if (!value || !valid()) return;
      const target = index === 0 ? rtc.b : rtc.a;
      if (!target.remoteDescription) { if (rtc.queues[index].length < 32) rtc.queues[index].push(value); return; }
      rtc.chains[index] = rtc.chains[index].then(() => {
        if (valid()) return target.addIceCandidate(value);
      }).catch(fail);
    };
    const opened = () => {
      if (!valid()) return;
      if (Date.now() - rtc.startedWallAt > RTC_CONNECT_TIMEOUT_MS && !m.active) { fail(new Error('连接在冻结或长延迟后才完成，废弃本轮')); return; }
      if (!rtc.opened && rtc.channelA?.readyState === 'open' && rtc.channelB?.readyState === 'open') {
        rtc.opened = true;
        if (m.openedInWindow) m.reconnects++;
        m.openedInWindow = true;
        m.consecutiveFailures = 0; m.nextRetryAt = 0;
        clearTimeout(rtc.timeout); m.lastError = null;
        antiFreezeSetState('webRTC', '本地数据通道open（不保证防冻结）', true);
        updateAntiFreezeWindow();
      }
    };
    const bind = channel => {
      channel.onopen = opened;
      channel.onerror = () => fail(new Error('本地数据通道错误'));
      channel.onclose = () => { if (antiFreezeRTC === rtc) fail(new Error('本地数据通道关闭')); };
    };
    try {
      // 仅两端本页环回；无STUN/TURN服务器，不传输业务内容、不申请媒体权限。
      rtc.a = new window.RTCPeerConnection({ iceServers: [] });
      rtc.b = new window.RTCPeerConnection({ iceServers: [] });
      rtc.a.onicecandidate = event => candidate(0, event.candidate);
      rtc.b.onicecandidate = event => candidate(1, event.candidate);
      rtc.b.ondatachannel = event => { if (!valid()) { try { event.channel.close(); } catch (_) {} return; }
        rtc.channelB = event.channel; bind(rtc.channelB); opened(); };
      rtc.channelA = rtc.a.createDataChannel('local-background-scheduler'); bind(rtc.channelA);
      for (const pc of [rtc.a, rtc.b]) pc.onconnectionstatechange = () => {
        if (!valid()) return;
        if (['failed', 'closed'].includes(pc.connectionState)) {
          fail(new Error('本地PeerConnection:' + pc.connectionState)); return;
        }
        if ([rtc.a, rtc.b].some(peer => peer.connectionState === 'disconnected')) {
          if (rtc.disconnectedAt === null) {
            rtc.disconnectedAt = Date.now();
            antiFreezeEvent('webRTC', 'disconnected-grace-start', { graceMs: RTC_DISCONNECTED_GRACE_MS });
          }
          antiFreezeSetState('webRTC', '连接临时disconnected，等待恢复');
        } else if (rtc.disconnectedAt !== null) {
          rtc.disconnectedAt = null;
          antiFreezeEvent('webRTC', 'disconnected-recovered');
          if (rtc.opened) antiFreezeSetState('webRTC', '本地数据通道open（不保证防冻结）', true);
        }
      };
      antiFreezeSetState('webRTC', '等待本地通道连接', false, true);
      rtc.timeout = setTimeout(() => fail(new Error('本地通道12秒连接超时')), RTC_CONNECT_TIMEOUT_MS);
      (async () => {
        const offer = await rtc.a.createOffer(); if (!valid()) return;
        await rtc.a.setLocalDescription(offer); if (!valid()) return;
        await rtc.b.setRemoteDescription(rtc.a.localDescription); if (!valid()) return;
        for (const item of rtc.queues[0].splice(0)) candidate(0, item);
        const answer = await rtc.b.createAnswer(); if (!valid()) return;
        await rtc.b.setLocalDescription(answer); if (!valid()) return;
        await rtc.a.setRemoteDescription(rtc.b.localDescription); if (!valid()) return;
        for (const item of rtc.queues[1].splice(0)) candidate(1, item);
        opened();
      })().catch(fail);
    } catch (error) { fail(error); }
  }

  function syncAntiFreezeModules(reason) {
    recordBackgroundEligibilityChange(reason);
    syncAntiFreezeWindow(reason);
    if (antiFreezeBackgroundEligible()) {
      startAntiFreezeRTC();
    } else {
      // 已停止模块不会反复写日志；延迟完成的异步申请也必须重新检查资格。
      stopAntiFreezeRTC(reason);
    }
    updateAntiFreezeWindow();
    if (antiFreezeBackgroundEligible()) persistAntiFreezeCheckpoint(reason);
  }
  function disposeAntiFreezeModules(reason) {
    syncAntiFreezeWindow(reason);
    stopAntiFreezeRTC(reason);
    persistAntiFreezeCheckpoint(reason, true);
  }
  function handleAntiFreezeLifecycle(name, event) {
    // isTrusted缺失也按未确认处理；用于标记测试派发的同名事件，不能伪称真实冻结。
    const trusted = event?.isTrusted === true;
    const snapshot = antiFreezeSnapshot();
    if (antiFreezeWindow && name === 'freeze' && trusted) {
      updateAntiFreezeWindow(); observeKeepaliveWindow(antiFreezeWindow, snapshot);
    }
    antiFreezeEvent('lifecycle', name, { trusted, snapshot });
    if (name === 'freeze') {
      if (trusted) {
        const flow = readBackgroundEligibilityState();
        const classification = flow.eligible && flow.realHidden ? 'active-background' :
          flow.pageHiddenByNavigation ? 'pagehide-or-cache' : 'outside-active-background';
        antiFreezeDiagnostic.confirmedFreezeEvents.push({ at: new Date().toISOString(),
          windowId: antiFreezeWindow?.id || null, classification, eligibility: flow, snapshot });
        if (antiFreezeDiagnostic.confirmedFreezeEvents.length > 40) {
          antiFreezeDiagnostic.confirmedFreezeEvents.shift(); antiFreezeDiagnostic.confirmedFreezeEventsDropped++;
        }
        if (classification === 'active-background') antiFreezeDiagnostic.activeBackgroundFreezeCount++;
        else antiFreezeDiagnostic.outsideActiveBackgroundFreezeCount++;
        antiFreezePendingFreeze = { at: Date.now(), window: antiFreezeWindow };
        if (antiFreezeWindow) {
          antiFreezeWindow.freezes++;
          antiFreezeWindow.freezeSnapshots.push({ at: new Date().toISOString(), snapshot });
          if (antiFreezeWindow.freezeSnapshots.length > 10) antiFreezeWindow.freezeSnapshots.shift();
        }
      }
      if (antiFreezeWindow && trusted) observeKeepaliveWindow(antiFreezeWindow, snapshot, true);
      persistAntiFreezeCheckpoint(trusted ? '真实freeze' : '未确认freeze事件', true);
      persistKeepaliveRound(trusted ? '真实freeze' : '未确认freeze事件', true);
    } else if (trusted && antiFreezePendingFreeze !== null) {
      const frozen = antiFreezePendingFreeze;
      const elapsedMs = Math.max(0, Date.now() - frozen.at);
      antiFreezePendingFreeze = null;
      antiFreezeDiagnostic.confirmedFrozenMs += elapsedMs;
      if (frozen.window) {
        frozen.window.confirmedFrozenMs += elapsedMs;
        observeKeepaliveWindow(frozen.window, snapshot, true);
      }
      antiFreezeEvent('lifecycle', 'confirmed-frozen-gap', { elapsedMs, frozenWindowId: frozen.window?.id || null });
      persistAntiFreezeCheckpoint('真实resume', true); persistKeepaliveRound('真实resume', true);
    }
  }
  function antiFreezeExport() {
    updateAntiFreezeWindow();
    const freezes = antiFreezeDiagnostic.confirmedFreezeEvents;
    const candidates = {
      title: snapshot => snapshot.titleTimer,
      visibility: snapshot => snapshot.websiteVisibilityProtected,
      webRTC: snapshot => snapshot.rtcOpen && snapshot.modules.webRTC.active
    };
    const evidence = Object.fromEntries(Object.entries(candidates).map(([name, running]) => [name, {
      observedAtRetainedConfirmedFreezes: freezes.filter(x => running(x.snapshot)).length,
      retainedConfirmedFreezeSnapshots: freezes.length,
      conclusion: '仅表示冻结时的实际状态；短时对照之外的稳定性仍需实际验证'
    }]));
    return { ...antiFreezeDiagnostic, modules: Object.fromEntries(Object.entries(antiFreezeModules).map(([name, m]) => [name, { ...m }])),
      candidateEvidence: evidence, currentSnapshot: antiFreezeSnapshot(), generatedAt: new Date().toISOString() };
  }
  // 沿用原有2秒调度和可见性事件，不为诊断增加后台轮询、音频或网络请求。
  let keepaliveLastCheckpointAt = -Infinity;
  let keepaliveRecoverySuccesses = 0;
  function keepaliveActual(snapshot = antiFreezeSnapshot()) {
    return { title: snapshot.titleTimer, webRTC: snapshot.rtcOpen && snapshot.modules.webRTC.active };
  }
  function keepaliveExpectedBackground() { return Object.keys(KEEPALIVE_CONFIG); }
  function keepaliveCounters() {
    return { pauses: playbackPauseDiagnostic.events,
      nonEndedPauses: Math.max(0, playbackPauseDiagnostic.events - playbackPauseDiagnostic.endedEvents),
      recoveries: keepaliveRecoverySuccesses,
      requests: progressReportDiagnostic.requests, responses: progressReportDiagnostic.responses,
      networkFailures: progressReportDiagnostic.networkFailures, httpFailures: progressReportDiagnostic.httpFailures };
  }
  function initializeKeepaliveWindow(w) {
    w.observation = {
      runId: keepaliveRun.id, profile: keepaliveRun.profile, config: { ...KEEPALIVE_CONFIG },
      firstReadyAt: null, readyObservedMs: 0,
      maxObservationGapMs: 0, observations: 0, moduleNotReadyObservations: 0,
      unreadyAfterReady: 0, unexpectedModules: [], failuresAtStart: Object.fromEntries(
        Object.entries(antiFreezeModules).map(([name, m]) => [name, m.failures])),
      failureDeltas: {}, unsupportedModules: [], startupIncompleteModules: [],
      startCounters: keepaliveCounters(), counterDeltas: {},
      mediaStallEpisodes: 0, maxMediaNoAdvanceMs: 0,
      outcome: '尚未采样', mediaNoAdvanceObservationLimited: false
    };
  }
  function observeKeepaliveWindow(w, snapshot, ending = false) {
    if (!w.observation) initializeKeepaliveWindow(w);
    const x = w.observation, now = Date.now(), actual = keepaliveActual(snapshot);
    const expected = keepaliveExpectedBackground();
    const unexpected = Object.keys(actual).filter(name => !KEEPALIVE_CONFIG[name] && actual[name]);
    for (const name of unexpected) if (!x.unexpectedModules.includes(name)) x.unexpectedModules.push(name);
    x.failureDeltas = Object.fromEntries(Object.entries(antiFreezeModules)
      .map(([name, m]) => [name, Math.max(0, m.failures - (x.failuresAtStart[name] || 0))]));
    x.unsupportedModules = expected.filter(name => antiFreezeModules[name]?.supported === false);
    const ready = expected.every(name => actual[name]) && unexpected.length === 0;
    // 结束或恢复事件也计算采样间隙，防止前台先到而漏记冻结期间的大间隔。
    const gap = x.lastObservedAt === undefined ? 0 : Math.max(0, now - x.lastObservedAt);
    x.maxObservationGapMs = Math.max(x.maxObservationGapMs, gap);
    x.mediaNoAdvanceObservationLimited ||= gap > 6000;
    if (!ending) {
      // 只累计相邻采样均就绪且间隔正常的时长；大间隙不伪称持续运行。
      if (ready && x.lastReady && gap <= 6000) x.readyObservedMs += gap;
      if (ready && x.firstReadyAt === null) x.firstReadyAt = new Date(now).toISOString();
      if (!ready) {
        x.moduleNotReadyObservations++;
        if (x.firstReadyAt !== null) x.unreadyAfterReady++;
      }
      x.lastObservedAt = now; x.lastReady = ready; x.observations++;
      if (currentVideo?.isConnected && !currentVideo.ended && !currentVideo.seeking) {
        const id = diagnosticVideoIds.get(currentVideo) || null;
        const time = currentVideo.currentTime;
        if (id !== x.lastMediaId || !Number.isFinite(time) || time !== x.lastMediaTime) {
          x.mediaUnchangedSince = now; x.mediaStallMarked = false;
        } else {
          const stalledMs = Math.max(0, now - x.mediaUnchangedSince);
          x.maxMediaNoAdvanceMs = Math.max(x.maxMediaNoAdvanceMs, stalledMs);
          if (stalledMs >= 15000 && !x.mediaStallMarked) {
            x.mediaStallMarked = true; x.mediaStallEpisodes++;
            antiFreezeEvent('observation', 'media-no-advance', { videoId: id, stalledMs,
              paused: currentVideo.paused, readyState: currentVideo.readyState });
          }
        }
        x.lastMediaId = id; x.lastMediaTime = time;
      } else {
        x.lastMediaId = null; x.lastMediaTime = null;
        x.mediaUnchangedSince = now; x.mediaStallMarked = false;
      }
    }
    // 结束事件发生在模块已清理之后，不把正常清理计为中途失活。
    x.startupIncompleteModules = x.firstReadyAt === null && w.wallElapsedMs >= 15000 ?
      expected.filter(name => !actual[name]) : [];
    const counters = keepaliveCounters();
    x.counterDeltas = Object.fromEntries(Object.entries(counters)
      .map(([key, value]) => [key, Math.max(0, value - (x.startCounters[key] || 0))]));
    const failures = expected.some(name => (x.failureDeltas[name] || 0) > 0);
    if (w.freezes > 0) x.outcome = '观察到真实冻结：查看冻结时模块快照';
    else if (x.unsupportedModules.length || x.startupIncompleteModules.length) x.outcome = '保活模块未就绪或不支持';
    else if (failures || x.unreadyAfterReady > 0) x.outcome = '曾发生模块失活或重连，未记录真实冻结';
    else if (x.maxObservationGapMs > 6000) x.outcome = '存在采样大间隙，未记录真实冻结';
    else x.outcome = x.firstReadyAt === null ? '保活模块启动中' : '已观察区间内未记录真实冻结';
  }
  function keepaliveWindowSummary(w) {
    const x = w.observation;
    return { id: w.id, startedAt: w.startedAt, endAt: w.endAt, endReason: w.endReason,
      wallElapsedMs: w.wallElapsedMs, freezes: w.freezes, confirmedFrozenMs: w.confirmedFrozenMs,
      profile: x?.profile, outcome: x?.outcome, firstReadyAt: x?.firstReadyAt,
      readyObservedMs: x?.readyObservedMs, maxObservationGapMs: x?.maxObservationGapMs,
      failureDeltas: x?.failureDeltas, unsupportedModules: x?.unsupportedModules,
      unexpectedModules: x?.unexpectedModules, startupIncompleteModules: x?.startupIncompleteModules,
      unreadyAfterReady: x?.unreadyAfterReady, counterDeltas: x?.counterDeltas,
      maxMediaNoAdvanceMs: x?.maxMediaNoAdvanceMs, mediaStallEpisodes: x?.mediaStallEpisodes,
      mediaNoAdvanceObservationLimited: x?.mediaNoAdvanceObservationLimited };
  }
  function keepaliveRoundSummary(reason) {
    return { version: '5.5.38', runId: keepaliveRun.id, profile: keepaliveRun.profile,
      config: { ...KEEPALIVE_CONFIG }, startedAt: keepaliveRun.startedAt,
      savedAt: new Date().toISOString(), reason,
      activeBackgroundFreezeCount: antiFreezeDiagnostic.activeBackgroundFreezeCount,
      outsideActiveBackgroundFreezeCount: antiFreezeDiagnostic.outsideActiveBackgroundFreezeCount,
      wasDiscarded: !!document.wasDiscarded,
      windows: antiFreezeDiagnostic.windows.slice(-8).map(keepaliveWindowSummary),
      freezeEvidence: antiFreezeDiagnostic.confirmedFreezeEvents.slice(-3).map(e => ({
        at: e.at, classification: e.classification, windowId: e.windowId,
        actual: keepaliveActual(e.snapshot), eligibility: e.eligibility
      })) };
  }
  function persistKeepaliveRound(reason, force = false) {
    const now = diagnosticNow();
    if (!force && now - keepaliveLastCheckpointAt < 30000) return;
    keepaliveLastCheckpointAt = now;
    try { sessionStorage.setItem(KEEPALIVE_RUN_KEY, JSON.stringify(keepaliveRoundSummary(reason))); }
    catch (error) { keepaliveRun.checkpointError = antiFreezeError(error); }
  }
  function keepaliveDiagnosticMaintenance() {
    if (antiFreezeWindow) {
      updateAntiFreezeWindow();
      observeKeepaliveWindow(antiFreezeWindow, antiFreezeSnapshot());
      persistKeepaliveRound('观察检查点');
    }
  }
  function keepaliveExportData() {
    updateAntiFreezeWindow();
    return {
      scriptVersion: SCRIPT_VERSION,
      courseScope: { generation: courseScopeEpoch, hasCourseIdentity: !!activeCoursePageKey, awaitingConfirmation: courseChangePending },
      version: '5.5.38', baseVersion: '5.5.37',
      keepalive: { ...keepaliveRun, summary: keepaliveRoundSummary('导出'),
        limits: '短时对照支持RTC；标题独立作用和长时间稳定性尚未证实' },
      antiFreezeDiagnostic: antiFreezeExport(), lifecycleDiagnostic,
      backgroundTitleDiagnostic: { ...backgroundTitleDiagnostic, titleTimerActive: backgroundTitleTimer !== null },
      courseEndDiagnostic, progressReportHistory, playbackAttemptDiagnostic,
      examFlowDiagnostic, playbackPauseDiagnostic: { ...playbackPauseDiagnostic },
      anomalyDiagnostic: { ...anomalyDiagnostic }, criticalRecords: criticalDiagnosticRecords,
      visibilityProtectionHooks, progressReportDiagnostic, diagnosticHooks: diagnosticHookStatus,
      wasDiscarded: !!document.wasDiscarded, targetVolume: COURSE_TEST_VOLUME,
      generatedAt: new Date().toISOString(), userAgent: navigator.userAgent,
      records: playbackDiagnosticRecords
    };
  }
  const henanDiagnosticExport = createDiagnosticExporter(window, () => !realDocumentHidden(), () => {
    recordPlaybackDiagnostic('诊断日志导出');
    persistKeepaliveRound('导出', true);
    const support = safeSupportSnapshot();
    return {
      filename: 'course-keepalive-' + keepaliveRun.profile + '-' + keepaliveRun.id + '.txt',
      data: { ...keepaliveExportData(), platform: 'henan_cme', page: support.page, support }
    };
  });

  function diagnosticStackSource(stack) {
    const frames = String(stack || '').split('\n');
    const wrapper = frames.findIndex(line => line.includes('at HTMLMediaElement.pause ('));
    if (wrapper >= 0 && frames[wrapper + 1]?.includes('at handleCourseVideoLoad (')) return '脚本切课时暂停旧源';
    const sites = [
      'https://yuancheng.henanyixue.com/static/1.1.20/js/playVideo-B59Q9S1Y.js:',
      'https://yuancheng.henanyixue.com/static/1.1.22/js/playVideo-CRvsOFQU.js:'
    ];
    const fromPlayer = line => sites.some(site => line.includes(site));
    if (frames.some(line => fromPlayer(line) && line.includes('at HTMLDocument.N ('))) return '网站页面隐藏回调 N';
    if (frames.some(line => fromPlayer(line) && /at x \(/.test(line))) return '网站进度检查 x（分支待核对）';
    if (frames.some(line => line.includes('at startCourseAutomation ('))) return '脚本启动课程检查';
    if (frames.some(fromPlayer)) {
      return frames.some(line => line.includes('handleFragLoadError')) ?
        '网站播放器分片加载错误处理' : '网站播放器代码（分支待核对）';
    }
    return '其他脚本调用';
  }

  function readDiagnosticPopupState() {
    let checkinPopupPresent = false, checkinPopupVisible = false;
    let fastForwardWarningPresent = false, fastForwardWarningVisible = false;
    let learningRestrictionPresent = false, learningRestrictionVisible = false;
    const isVisible = node => {
      const overlay = node.closest?.('.el-overlay') || node;
      return !!node.isConnected && !!overlay.getClientRects?.().length &&
        (typeof getComputedStyle !== 'function' || getComputedStyle(overlay).visibility !== 'hidden');
    };
    for (const dialog of document.querySelectorAll('.el-dialog.myDialogClass')) {
      if ((dialog.textContent || '').includes('打卡') && dialog.querySelector('.vertifyWrap')) {
        checkinPopupPresent = true;
        checkinPopupVisible ||= isVisible(dialog);
      }
    }
    for (const node of [...document.querySelectorAll('.el-message, .el-message-box, .van-toast'),
      ...document.querySelectorAll('.el-dialog, [role="alert"], [role="dialog"]')]) {
      const text = (node.textContent || '').replace(/\s+/g, '');
      if (text.includes('课程学习存在异常') && /账号(?:会|已)?封禁/.test(text)) {
        learningRestrictionPresent = true;
        learningRestrictionVisible ||= isVisible(node);
      }
      if (text.includes('请勿尝试快进视频')) {
        fastForwardWarningPresent = true;
        fastForwardWarningVisible ||= isVisible(node);
      }
    }
    return { checkinPopupPresent, checkinPopupVisible, fastForwardWarningPresent, fastForwardWarningVisible, learningRestrictionPresent, learningRestrictionVisible };
  }

  function removeHenanLightWarnings() {
    for (const node of document.querySelectorAll('.el-message, .van-toast')) {
      const text = (node.textContent || '').replace(/\s+/g, '');
      if (!/请勿尝试快进|违规学习/.test(text) || /封禁|限制.{0,8}小时|课程学习存在异常/.test(text)) continue;
      node.remove();
      recordPlaybackDiagnostic('已移除网页轻提示', currentVideo, { warningType: '快进或违规学习提示' });
    }
  }

  function observeDiagnosticPopupState() {
    removeHenanLightWarnings();
    const state = readDiagnosticPopupState();
    const signature = JSON.stringify(state);
    if (signature === diagnosticPopupSignature) return;
    const initial = !diagnosticPopupSignature;
    const previous = diagnosticPopupLastState || {};
    if (state.fastForwardWarningPresent && !previous.fastForwardWarningPresent) anomalyDiagnostic.warningAppearances++;
    if (state.learningRestrictionPresent && !previous.learningRestrictionPresent) anomalyDiagnostic.restrictionAppearances++;
    diagnosticPopupSignature = signature;
    diagnosticPopupLastState = state;
    if (!initial || state.checkinPopupPresent || state.fastForwardWarningPresent || state.learningRestrictionPresent) {
      if (state.fastForwardWarningPresent || state.learningRestrictionPresent) anomalyDiagnostic.lastWarningAt = new Date().toISOString();
      recordPlaybackDiagnostic('暂停相关弹窗变化', currentVideo, { ...state, ...recentForwardSeekContext(currentVideo) });
    }
    ensureCourseWarningPaused(state);
  }

  function observeDiagnosticTimeupdate(video) {
    const now = diagnosticNow(), source = diagnosticSource(video);
    const previous = diagnosticTimeupdates.get(video);
    const observation = {
      at: now, currentTime: video.currentTime, rate: video.playbackRate,
      paused: video.paused, source, lastLoggedAt: previous?.lastLoggedAt ?? now
    };
    diagnosticTimeupdates.set(video, observation);
    if (!previous || previous.source !== source) return;
    const elapsed = (now - previous.at) / 1000;
    const mediaDelta = video.currentTime - previous.currentTime;
    const expected = previous.paused ? 0 : elapsed * previous.rate;
    const difference = mediaDelta - expected;
    observation.intervalSeconds = elapsed;
    observation.mediaDeltaSeconds = mediaDelta;
    observation.expectedSeconds = expected;
    observation.differenceSeconds = difference;
    const gap = elapsed > 2.5;
    const jump = mediaDelta < -0.5 || difference > 2;
    if (!gap && !jump && now - observation.lastLoggedAt < 10000) return;
    observation.lastLoggedAt = now;
    recordPlaybackDiagnostic(jump ? 'timeupdate进度变化' : gap ? 'timeupdate间隔增大' : 'timeupdate观测', video, {
      timeupdateIntervalSeconds: elapsed, timeupdateMediaDeltaSeconds: mediaDelta,
      timeupdateExpectedSeconds: expected, timeupdateDifferenceSeconds: difference
    });
  }

  function recordDiagnosticSeekCall(video, value, method) {
    if (video?.tagName !== 'VIDEO') return;
    const stack = new Error('进度写入来源').stack;
    const detail = {
      previousTime: video.currentTime, requestedTime: typeof value === 'number' ? value : null,
      requestedValueType: typeof value, seekMethod: method,
      seekCallSource: diagnosticStackSource(stack), stack
    };
    const now = diagnosticNow();
    detail.seekDeltaSeconds = detail.requestedTime === null ? null : detail.requestedTime - detail.previousTime;
    detail.fragmentLoadErrorRecovery = detail.seekCallSource === '网站播放器分片加载错误处理';
    if (Number.isFinite(detail.seekDeltaSeconds) && detail.seekDeltaSeconds > 0) {
      const recent = { at: now, time: new Date().toISOString(), source: diagnosticSource(video),
        deltaSeconds: detail.seekDeltaSeconds, origin: detail.seekCallSource,
        fragmentLoadErrorRecovery: detail.fragmentLoadErrorRecovery, readyState: video.readyState };
      recentForwardSeeks.set(video, recent);
      anomalyDiagnostic.forwardSeekCalls++;
      if (detail.fragmentLoadErrorRecovery) anomalyDiagnostic.fragmentRecoverySeeks++;
      anomalyDiagnostic.lastForwardSeek = { time: recent.time, deltaSeconds: recent.deltaSeconds,
        origin: recent.origin, fragmentLoadErrorRecovery: recent.fragmentLoadErrorRecovery, readyState: recent.readyState };
    }
    diagnosticSeekCalls.set(video, { at: now, ...detail });
    recordPlaybackDiagnostic('视频进度写入', video, { ...detail, ...recentForwardSeekContext(video) });
    return detail;
  }

  function recentForwardSeekContext(video) {
    const seek = video && recentForwardSeeks.get(video);
    const age = seek ? diagnosticNow() - seek.at : -1;
    // 仅关联同一媒体源且两分钟内的写入；不把相关性当作封禁原因。
    if (!seek || seek.source !== diagnosticSource(video) || age < 0 || age > 120000) return {};
    return { recentForwardSeekAgeMs: age, recentForwardSeekDeltaSeconds: seek.deltaSeconds,
      recentForwardSeekOrigin: seek.origin, recentForwardSeekWasFragmentRecovery: seek.fragmentLoadErrorRecovery,
      recentForwardSeekReadyState: seek.readyState };
  }

  function noteForwardedProgressRollback(video, value, detail) {
    if (video !== currentVideo || !video?.isConnected || video.ended || isExamPage() || enteringExam ||
        !detail || !Number.isFinite(value) ||
        !Number.isFinite(detail.previousTime) || value < 0 || value >= detail.previousTime ||
        !matchesKnownProgressCheck(detail.stack)) return;
    anomalyDiagnostic.progressRollbacks++;
    pauseForCourseWarning('网页进度异常回退', video);
  }

  function matchesKnownProgressCheck(stack) {
    return String(stack || '').split('\n').some(line =>
      /^at x \(https:\/\/yuancheng\.henanyixue\.com\/static\/1\.1\.20\/js\/playVideo-B59Q9S1Y\.js:89:\d+\)$/.test(line.trim()));
  }

  function shouldBlockFastForwardRollback(video, value, detail) {
    if (!DISABLE_FAST_FORWARD_RESPONSE_TEST || !canContinueCourseFlow(video, true) ||
        video.readyState < 2 || video.error || typeof value !== 'number' || !Number.isFinite(value) || value < 0 ||
        !detail || !matchesKnownProgressCheck(detail.stack) || value >= detail.previousTime) return false;
    // 用户上传源码中 x() 唯一的 seek() 是快进检测后的回退。只拦截该构建、该课程的倒退写入。
    fastForwardRollbackBlocks.set(video, { at: diagnosticNow(), source: diagnosticSource(video) });
    recordPlaybackDiagnostic('已屏蔽快进检测回退', video, detail);
    return true;
  }

  function hasRecentFastForwardRollback(video) {
    const blocked = video && fastForwardRollbackBlocks.get(video);
    return !!(DISABLE_FAST_FORWARD_RESPONSE_TEST && canContinueCourseFlow(video, true) && blocked &&
      blocked.source === diagnosticSource(video) && diagnosticNow() - blocked.at >= 0 && diagnosticNow() - blocked.at <= 1000);
  }

  function hideConfirmedFastForwardWarning() {
    removeHenanLightWarnings();
  }

  // 普通进度写入原样转发；测试开关仅阻止已确认 x() 分支回退当前课程，不修改时间 getter。
  try {
    const descriptor = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime');
    if (descriptor?.configurable && descriptor.get && descriptor.set) {
      Object.defineProperty(HTMLMediaElement.prototype, 'currentTime', {
        ...descriptor,
        set(value) {
          let detail;
          try { detail = recordDiagnosticSeekCall(this, value, 'currentTime'); } catch {}
          if (shouldBlockFastForwardRollback(this, value, detail)) return;
          const result = Reflect.apply(descriptor.set, this, [value]);
          try { noteForwardedProgressRollback(this, value, detail); } catch (error) {
            console.warn('[课程助手] 异常回退诊断失败', String(error));
          }
          return result;
        }
      });
      diagnosticHookStatus.currentTime = true;
    }
    const fastSeekDescriptor = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'fastSeek');
    if (fastSeekDescriptor?.configurable && typeof fastSeekDescriptor.value === 'function') {
      Object.defineProperty(HTMLMediaElement.prototype, 'fastSeek', {
        ...fastSeekDescriptor,
        value: function(...args) {
          let detail;
          try { detail = recordDiagnosticSeekCall(this, args[0], 'fastSeek'); } catch {}
          if (shouldBlockFastForwardRollback(this, args[0], detail)) return;
          const result = Reflect.apply(fastSeekDescriptor.value, this, args);
          try { noteForwardedProgressRollback(this, args[0], detail); } catch (error) {
            console.warn('[课程助手] 异常回退诊断失败', String(error));
          }
          return result;
        }
      });
      diagnosticHookStatus.fastSeek = true;
    }
  } catch (error) {
    recordPlaybackDiagnostic('进度写入诊断安装失败', null, { error: String(error) });
  }

  function canSetCourseAudio(video) {
    return automationStarted && !manualPaused && !backgroundPageHidden && !isExamPage() && !enteringExam &&
      !!video && video === currentVideo && video.tagName === 'VIDEO' && video.isConnected && !video.ended;
  }

  function readCourseVolumeUI(video) {
    const root = video?.closest?.('.by-player');
    return {
      displayedVolume: root?.querySelector('.by-player__volume-pct')?.textContent?.trim(),
      volumeFill: root?.querySelector('.by-player__volume-fill')?.style?.height,
      volumeThumb: root?.querySelector('.by-player__volume-thumb')?.style?.bottom
    };
  }

  function courseVolumeMatchesTarget(video) {
    return Number.isFinite(video?.volume) && Math.abs(video.volume - COURSE_TEST_VOLUME) <= 1e-9 &&
      (COURSE_TEST_VOLUME === 0 || video.muted === false);
  }

  function courseVolumeUIIsTarget(ui) {
    // 原网页数字 Math.round，轨道 toFixed(1)；同时核验真实媒体音量，避免仅看文字。
    const displayed = String(Math.round(COURSE_TEST_VOLUME * 100));
    const position = Number((COURSE_TEST_VOLUME * 100).toFixed(1));
    return ui.displayedVolume === displayed && parseFloat(ui.volumeFill) === position && parseFloat(ui.volumeThumb) === position;
  }

  function courseVolumeUIHasMismatch(ui) {
    const displayed = String(Math.round(COURSE_TEST_VOLUME * 100));
    const position = Number((COURSE_TEST_VOLUME * 100).toFixed(1));
    return (ui.displayedVolume != null && ui.displayedVolume !== displayed) ||
      (ui.volumeFill != null && parseFloat(ui.volumeFill) !== position) ||
      (ui.volumeThumb != null && parseFloat(ui.volumeThumb) !== position);
  }

  function makeCourseVolumeSliderEvent(type, rect) {
    const targetY = rect.top + rect.height * (1 - COURSE_TEST_VOLUME);
    const event = new MouseEvent(type, {
      view: window, bubbles: true, cancelable: true, button: 0,
      clientX: rect.left + rect.width / 2, clientY: targetY
    });
    // 部分浏览器的 MouseEventInit 把坐标取整。只在合成事件上补足亚像素坐标，
    // 仍由原网页 n()->setVolume() 更新播放器，不直接写媒体属性或组件内部状态。
    if (event.clientY !== targetY) Object.defineProperty(event, 'clientY', { value: targetY });
    const actualTarget = 1 - Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    if (!Number.isFinite(actualTarget) || Math.abs(actualTarget - COURSE_TEST_VOLUME) > 1e-9) {
      throw new Error('音量事件坐标无法表达目标音量');
    }
    return event;
  }

  function syncCourseVolumeBySlider(video = currentVideo) {
    if (!canSetCourseAudio(video)) return Promise.resolve(false);
    const root = video.closest?.('.by-player');
    const panel = root?.querySelector('.by-player__volume');
    if (!panel) return Promise.resolve(false);
    const source = diagnosticSource(video);
    let sync = courseVolumeUISync.get(video);
    if (!sync || sync.root !== root || sync.source !== source) {
      sync?.cancel?.();
      sync = { pending: false, verified: false, lastAttempt: -Infinity, root, source, token: 0 };
      courseVolumeUISync.set(video, sync);
    }
    if (!courseVolumeMatchesTarget(video)) sync.verified = false;
    const ui = readCourseVolumeUI(video);
    if (courseVolumeMatchesTarget(video) && courseVolumeUIIsTarget(ui)) {
      sync.verified = true;
      return Promise.resolve(true);
    }
    const mismatch = courseVolumeUIHasMismatch(ui);
    if (!mismatch && sync.verified) return Promise.resolve(courseVolumeMatchesTarget(video));
    if (sync.pending) return sync.promise;
    if (Date.now() - sync.lastAttempt < 5000) return Promise.resolve(courseVolumeMatchesTarget(video));
    sync.pending = true;
    sync.lastAttempt = Date.now();
    const token = ++sync.token;
    let resolveReady, finished = false, applied = false, fallbackTimer = null;
    sync.promise = new Promise(resolve => { resolveReady = resolve; });
    const active = () => canSetCourseAudio(video) && video.closest?.('.by-player') === root &&
      diagnosticSource(video) === source && courseVolumeUISync.get(video) === sync && sync.token === token;
    const openedByScript = !panel.querySelector('.by-player__volume-track');
    const closePanel = () => {
      if (openedByScript && panel.isConnected && !panel.matches?.(':hover')) {
        panel.dispatchEvent(new MouseEvent('mouseleave', { view: window }));
      }
    };
    const finish = (success, reason) => {
      if (finished) return;
      finished = true;
      if (fallbackTimer !== null) clearTimeout(fallbackTimer);
      sync.pending = false;
      sync.cancel = null;
      resolveReady(success);
      if (!success) {
        closePanel();
        if (active()) recordPlaybackDiagnostic('音量滑块同步未完成', video, { reason });
        return;
      }
      // 播放只等待真实媒体音量；界面文字/轨道在后续渲染后单独核验。
      recordPlaybackDiagnostic('播放前音量已就绪', video, {
        targetVolume: COURSE_TEST_VOLUME, targetVolumePercent: COURSE_TEST_VOLUME * 100
      });
      setTimeout(() => {
        if (!active()) { closePanel(); return; }
        const after = readCourseVolumeUI(video);
        sync.verified = courseVolumeMatchesTarget(video) && courseVolumeUIIsTarget(after);
        recordPlaybackDiagnostic(sync.verified ? '音量滑块同步成功' : '音量滑块同步未完成', video, {
          volumeSyncMethod: 'slider-mousedown', targetVolume: COURSE_TEST_VOLUME,
          targetVolumePercent: COURSE_TEST_VOLUME * 100, volumeUISynced: sync.verified, ...after
        });
        closePanel();
      }, 50);
    };
    sync.cancel = () => finish(false, '播放器或媒体源已切换');
    try {
      if (openedByScript) panel.dispatchEvent(new MouseEvent('mouseenter', { view: window }));
    } catch (error) { finish(false, String(error)); return sync.promise; }
    const attempt = () => {
      if (finished) return;
      if (!active()) { finish(false, '流程已暂停或播放器已切换'); return; }
      if (applied) {
        if (courseVolumeMatchesTarget(video)) finish(true);
        return;
      }
      const track = panel.querySelector('.by-player__volume-track');
      const rect = track?.getBoundingClientRect();
      if (!rect || !Number.isFinite(rect.height) || rect.height <= 0 || !Number.isFinite(rect.top) || !Number.isFinite(rect.bottom)) {
        return;
      }
      let downEvent, upEvent;
      try {
        downEvent = makeCourseVolumeSliderEvent('mousedown', rect);
        upEvent = makeCourseVolumeSliderEvent('mouseup', rect);
      } catch (error) { finish(false, String(error)); return; }
      try {
        // 使用源码的 mousedown 处理函数，让播放器自身设置0%，兼容其自动静音行为。
        // 不发送 click，不触发播放/暂停或静音按钮。
        applied = true;
        track.dispatchEvent(downEvent);
      } catch (error) { finish(false, String(error)); return; }
      finally {
        // 源码会为拖动注册 document 监听器，必须配对 mouseup 解除。
        try { document.dispatchEvent(upEvent); }
        catch (error) { finish(false, String(error)); }
      }
      if (!finished && courseVolumeMatchesTarget(video)) finish(true);
    };
    // Vue的DOM挂载和音量watch通常由微任务完成，后台无需等节流后的定时器。
    // 有限三次微任务复查，加一次50ms兜底；不会建立循环或重复mousedown。
    fallbackTimer = setTimeout(() => {
      attempt();
      if (!finished) finish(false, applied ? '滑块事件未更新实际音量' : '音量轨道尚未显示');
    }, 50);
    Promise.resolve().then(attempt).then(attempt).then(attempt).catch(error => finish(false, String(error)));
    return sync.promise;
  }

  document.addEventListener('mouseover', event => {
    const panel = event.target?.closest?.('.by-player__volume');
    if (panel && panel === currentVideo?.closest?.('.by-player')?.querySelector('.by-player__volume')) {
      syncCourseVolumeBySlider(currentVideo);
    }
  }, true);

  function readPlaybackPresentationDiagnostic(video) {
    const rect = video?.getBoundingClientRect?.();
    return {
      pictureInPictureActive: !!document.pictureInPictureElement,
      videoInPictureInPicture: !!video && document.pictureInPictureElement === video,
      fullscreenActive: !!document.fullscreenElement,
      viewportWidth: window.innerWidth, viewportHeight: window.innerHeight,
      outerWindowWidth: window.outerWidth, outerWindowHeight: window.outerHeight,
      renderedVideoWidth: rect?.width, renderedVideoHeight: rect?.height
    };
  }

  function recordPlaybackDiagnostic(type, video = currentVideo, detail = {}) {
    if (type === '课程恢复成功') keepaliveRecoverySuccesses++;
    if (video && !diagnosticVideoIds.has(video)) diagnosticVideoIds.set(video, nextDiagnosticVideoId++);
    const now = diagnosticNow();
    const lastSample = video && diagnosticSamples.get(video);
    const lastUpdate = video && diagnosticTimeupdates.get(video);
    const lastPause = video && diagnosticPauseCalls.get(video);
    const lastSeek = video && diagnosticSeekCalls.get(video);
    const sampleDetail = {};
    if (type === '播放采样' && video) {
      const source = diagnosticSource(video);
      if (lastSample) {
        sampleDetail.sampleElapsedSeconds = (now - lastSample.at) / 1000;
        sampleDetail.sampleMediaDeltaSeconds = video.currentTime - lastSample.currentTime;
        sampleDetail.sampleSourceChanged = source !== lastSample.source;
        sampleDetail.samplePreviousPaused = lastSample.paused;
        sampleDetail.samplePreviousRate = lastSample.rate;
        sampleDetail.sampleIntervalDelayed = sampleDetail.sampleElapsedSeconds > 3;
        // 仅用于观测：期间发生暂停、跳转或变速时，差值不能直接当作快进结论。
        if (!sampleDetail.sampleSourceChanged) {
          sampleDetail.sampleExpectedSeconds = lastSample.paused ? 0 : sampleDetail.sampleElapsedSeconds * lastSample.rate;
          sampleDetail.sampleDifferenceSeconds = sampleDetail.sampleMediaDeltaSeconds - sampleDetail.sampleExpectedSeconds;
        }
      }
      diagnosticSamples.set(video, { at: now, currentTime: video.currentTime, rate: video.playbackRate, paused: video.paused, source });
    }
    const entry = {
      time: new Date().toISOString(), type, runId: keepaliveRun.id, profile: keepaliveRun.profile,
      monotonicMs: now,
      visibility: realDocumentVisibility(), focused: realDocumentHasFocus(),
      websiteVisibilityProtected: protectCourseVisibility(),
      videoId: video ? diagnosticVideoIds.get(video) : null,
      currentVideoId: currentVideo ? diagnosticVideoIds.get(currentVideo) : null,
      isCurrentVideo: !!video && video === currentVideo,
      playbackSourceId: video ? playbackMediaStates.get(video)?.id ?? null : null,
      playbackAttemptId: video ? playbackMediaStates.get(video)?.lastAttempt?.record.attemptId ?? null : null,
      connected: video?.isConnected, paused: video?.paused, ended: video?.ended,
      currentTime: video?.currentTime, readyState: video?.readyState,
      duration: video?.duration, playbackRate: video?.playbackRate, seeking: video?.seeking,
      networkState: video?.networkState, mediaErrorCode: video?.error?.code,
      lastTimeupdateAgoMs: lastUpdate ? now - lastUpdate.at : null,
      lastTimeupdateIntervalSeconds: lastUpdate?.intervalSeconds,
      lastTimeupdateMediaDeltaSeconds: lastUpdate?.mediaDeltaSeconds,
      lastTimeupdateDifferenceSeconds: lastUpdate?.differenceSeconds,
      lastPauseCallAgoMs: lastPause ? now - lastPause.at : null,
      lastPauseCallSource: lastPause?.source,
      lastPauseCallBlocked: lastPause?.blocked,
      pauseEventHasRecentForwardedCall: type === 'video.pause真实事件' ?
        !!lastPause && !lastPause.blocked && now - lastPause.at <= 1000 : undefined,
      lastSeekCallAgoMs: lastSeek ? now - lastSeek.at : null,
      lastSeekCallSource: lastSeek?.seekCallSource,
      lastSeekRequestedTime: lastSeek?.requestedTime,
      muted: video?.muted, volume: video?.volume,
      ...readCourseVolumeUI(video),
      volumeUISynced: !!video && !!courseVolumeUISync.get(video)?.verified,
      automationStarted, manualPaused, enteringExam, startupCourseCheckPending,
      anomalyGuardActive: anomalyDiagnostic.guardActive, anomalyGuardReason: anomalyDiagnostic.guardReason,
      courseStateChecking, courseScrollActive: !!courseScrollTimer,
      courseLoading: !!courseVideoLoad, courseLoadAttempts: courseVideoLoad?.attempts,
      courseLoadExhausted: !!courseVideoLoad?.exhausted,
      courseLoadSourceObserved: !!courseVideoLoad?.sourceObserved,
      courseLoadInitialIdMatch: courseVideoLoad?.initialIdMatch,
      courseLoadDurationMatch: courseVideoLoad?.durationMatch,
      courseLoadRequiresNewSource: courseVideoLoad?.requireNewSource,
      courseLoadTargetSelected: courseVideoLoad?.rowId ? !!courseVideoLoad.row?.querySelector('.indexLeft.animat') : undefined,
      courseLoadRowConnected: courseVideoLoad ? !!courseVideoLoad.row?.isConnected : undefined,
      sliderRecoveryPending: sliderRecoveryPending(), videoEndedAt,
      backgroundTitleTimerActive: backgroundTitleTimer !== null,
      ...readDiagnosticPopupState(), ...sampleDetail,
      ...(criticalDiagnosticTypes.has(type) ? { antiFreezeSnapshot: antiFreezeSnapshot() } : {}),
      ...(criticalDiagnosticTypes.has(type) ? readPlaybackPresentationDiagnostic(video) : {}),
      ...detail
    };
    if (type === '进度上报响应') {
      progressReportHistory.records.push({ time: entry.time, requestId: entry.requestId,
        transport: entry.transport, endpoint: entry.endpoint, reportedTime: entry.reportedTime,
        httpStatus: entry.httpStatus, businessCode: entry.businessCode, elapsedMs: entry.elapsedMs,
        networkFailure: entry.networkFailure });
      if (progressReportHistory.records.length > progressReportHistory.limit) {
        progressReportHistory.records.shift(); progressReportHistory.recordsDropped++;
      }
    }
    playbackDiagnosticRecords.push(entry);
    if (playbackDiagnosticRecords.length > 2000) {
      playbackDiagnosticRecords.shift();
      anomalyDiagnostic.ordinaryRecordsDropped++;
    }
    if (criticalDiagnosticTypes.has(type)) {
      criticalDiagnosticRecords.push(entry);
      if (criticalDiagnosticRecords.length > anomalyDiagnostic.criticalRecordLimit) {
        criticalDiagnosticRecords.shift();
        anomalyDiagnostic.criticalRecordsDropped++;
      }
    }
  }

  function scheduleFlowTimeout(fn, delay) {
    const scopeEpoch = courseScopeEpoch;
    const timer = setTimeout(() => {
      pendingFlowTimers.delete(timer);
      syncCourseScope();
      if (!backgroundPageHidden && scopeEpoch === courseScopeEpoch) fn();
    }, delay);

    pendingFlowTimers.add(timer);
    return timer;
  }

  function clearPendingFlowTimers() {
    if (backgroundResumeTimer !== null) {
      clearTimeout(backgroundResumeTimer);
      backgroundResumeTimer = null;
    }
    for (const timer of pendingFlowTimers) {
      clearTimeout(timer);
    }
    pendingFlowTimers.clear();
  }

  function matchesKnownVisibilityPause(stack) {
    // 仅匹配诊断日志和源码确认的构建：N -> ve -> 原生 pause。
    // 构建版本或函数名变化时不拦截，仍由后台恢复逻辑兜底。
    const sources = [
      'https://yuancheng.henanyixue.com/static/1.1.20/js/playVideo-B59Q9S1Y.js:',
      'https://yuancheng.henanyixue.com/static/1.1.22/js/playVideo-CRvsOFQU.js:'
    ];
    const frames = String(stack || '').split('\n');
    return sources.some(source =>
      frames.some(line => line.includes('at Proxy.ve (') && line.includes(source)) &&
      frames.some(line => line.includes('at HTMLDocument.N (') && line.includes(source))
    );
  }

  function matchesKnownCheckinPause(stack) {
    // 5.5.8 日志已确认这个位置随后创建打卡弹窗，且没有 seek 或快进警告。
    // 打卡必须精确匹配该构建行列；快进分支另由“已拦截回退”证据确认，不一概拦截 x()。
    const frame = 'at x (https://yuancheng.henanyixue.com/static/1.1.20/js/playVideo-B59Q9S1Y.js:89:2489)';
    const player = 'at Proxy.ve (https://yuancheng.henanyixue.com/static/1.1.20/js/playVideo-B59Q9S1Y.js:';
    const frames = String(stack || '').split('\n');
    return frames.some(line => line.trim() === frame) && frames.some(line => line.includes(player));
  }

  installCourseVisibilityProtection();
  const nativeVideoPause = HTMLMediaElement.prototype.pause;
  HTMLMediaElement.prototype.pause = function(...args) {
    const stack = this.tagName === 'VIDEO' ? new Error('暂停调用来源').stack : '';
    if (this.tagName === 'VIDEO') {
      const mediaState = playbackMediaState(this);
      diagnosticPauseCalls.set(this, { at: diagnosticNow(), source: diagnosticStackSource(stack), blocked: false,
        mediaSource: mediaState.source, mediaGeneration: mediaState.generation });
      recordPlaybackDiagnostic('pause调用', this, { stack });
      setTimeout(observeDiagnosticPopupState, 0);
    }
    if (this.tagName === 'VIDEO' && !this.paused && hasRecentFastForwardRollback(this) &&
        matchesKnownProgressCheck(stack) && !matchesKnownCheckinPause(stack) &&
        String(stack || '').includes('at Proxy.ve (https://yuancheng.henanyixue.com/static/1.1.20/js/playVideo-B59Q9S1Y.js:')) {
      diagnosticPauseCalls.get(this).blocked = true;
      recordPlaybackDiagnostic('已屏蔽快进检测暂停', this, { stack });
      return;
    }
    // 可见性保护之外，保留当前课程已知暂停调用的精准拦截。
    if (
      this === currentVideo && this.isConnected && !this.paused && !this.ended &&
      continuableVideos.has(this) && automationStarted && !manualPaused &&
      !isExamPage() && !enteringExam &&
      !startupCourseCheckPending && !courseStateChecking && !courseScrollTimer &&
      !courseVideoLoad &&
      !videoEndedAt && !awaitingExamAfterVideo &&
      ((realDocumentHidden() && matchesKnownVisibilityPause(stack)) || matchesKnownCheckinPause(stack))
    ) {
      diagnosticPauseCalls.get(this).blocked = true;
      recordPlaybackDiagnostic(matchesKnownCheckinPause(stack) ? '已拦截网页打卡暂停' : '已拦截页面隐藏暂停', this, { stack });
      return;
    }
    return Reflect.apply(nativeVideoPause, this, args);
  };

  function sliderRecoveryPending() {
    return Date.now() < sliderRecoveryUntil;
  }

  function videoIsPlaying() {
    return !!(
      currentVideo &&
      currentVideo.isConnected &&
      !currentVideo.paused &&
      !currentVideo.ended &&
      currentVideo.readyState >= 2
    );
  }

  function courseVideoNearEnd(video) {
    return !!(video && !video.ended && Number.isFinite(video.duration) && video.duration > 0 &&
      Number.isFinite(video.currentTime) && video.currentTime > 0 &&
      (video.duration - video.currentTime <= 5 || video.currentTime / video.duration >= 0.98));
  }

  const textOf = el => (el?.innerText || el?.textContent || '')
    .replace(/\s+/g, '')
    .trim();

  const normalize = value => String(value || '')
    .normalize('NFKC') // Match the backend's Unicode normalization; retain meaningful punctuation.
    .replace(/\s+/g, '')
    .replace(/[（）()]/g, '');

  function isExamPage() {
    return location.hash.includes('/remoteProject/examine/');
  }

  function clearExamConfirmTimer() {
    if (examConfirmTimer !== null) clearInterval(examConfirmTimer);
    examConfirmTimer = null;
  }

  function clearExamSubmitDelay() {
    if (examSubmitDelayTimer !== null) clearTimeout(examSubmitDelayTimer);
    examSubmitDelayTimer = null;
    examSubmitReadyAt = 0;
  }

  function syncExamSession() {
    const route = isExamPage() ? location.hash : '';
    if (route === activeExamRoute) return;
    activeExamRoute = route;
    examSessionId++;
    clearExamConfirmTimer();
    clearExamSubmitDelay();
    submitted = false;
    examSubmitSucceeded = false;
    advancing = false;
    lastPage = '';
    lastAdvanceAt = 0;
    questions = [];
    answeredPages.clear();
    examStartConfirmedButtons = new WeakSet();
    examSubmitConfirmedButtons = new WeakSet();
    examAnswerReviewConfirmedButtons = new WeakSet();
    examFeedbackReturnButtons = new WeakSet();
    examFlowLastState = '';
    if (route) {
      wasExamPage = true;
      enteringExam = false;
      courseVideoLoad = null;
      clearPendingFlowTimers();
      stopCourseScrollTest();
      if (examEnterResetTimer !== null) clearTimeout(examEnterResetTimer);
      examEnterResetTimer = null;
    }
  }

  function captureExamRequest() {
    syncExamSession();
    return { route: activeExamRoute, sessionId: examSessionId };
  }

  function isCurrentExamResponse(request) {
    syncExamSession();
    if (!isExamPage() || !request) return false;
    // 允许课程页预取后首次进入考试；离开又返回同一路由也属于新一场。
    return request.route ? request.route === activeExamRoute && request.sessionId === examSessionId :
      examSessionId === request.sessionId + 1;
  }

  function startAutomationFromDirectExam() {
    if (!isExamPage() || backgroundPageHidden) return false;
    syncExamSession();
    if (automationStarted) return false;

    automationStarted = true;
    manualPaused = false;
    rememberHenanAutomationResume();
    clearExamSubmitDelay();
    enteringExam = false;
    submitted = false;
    examSubmitSucceeded = false;
    advancing = false;
    lastPage = '';
    questions = [];
    answeredPages.clear();
    examStartConfirmedButtons = new WeakSet();
    examSubmitConfirmedButtons = new WeakSet();
    examAnswerReviewConfirmedButtons = new WeakSet();
    examFeedbackReturnButtons = new WeakSet();
    examFlowLastState = '';
    lastAdvanceAt = 0;
    wasExamPage = true;

    if (document.body) {
      createPauseControl();
      syncBackgroundKeepalive('人工进入考试');
      updatePauseControl();
      showExamStatus('检测到人工进入考试\n自动答题已启动', '#1677ff');
    }

    return true;
  }

  function removeCourseStatusBox() {
    if (courseStatusBox?.isConnected) courseStatusBox.remove();
    courseStatusBox = null;
    courseStatusColor = '';
    courseStatusClickable = null;
  }

  function removeExamStatusBox() {
    if (examStatusBox?.isConnected) examStatusBox.remove();
    examStatusBox = null;
    examStatusColor = '';
  }

  function isExamButton(el) {
    return /(进入|去|开始).{0,4}考试/.test(textOf(el));
  }

  function isEnabled(el) {
    return !!el && el.offsetParent !== null && !(
      el.disabled ||
      el.getAttribute('aria-disabled') === 'true' ||
      el.classList.contains('is-disabled') ||
      el.classList.contains('disabled')
    );
  }

  function findNextExamButton(context = null) {
    // 5.0：只允许当前课程的“待考试”标签触发考试，避免误点后续课程。
    const row = context ? context.row : currentCourseRow;
    if (!row?.isConnected || (context ? context.state : getCourseState(row)) !== '待考试') {
      return null;
    }

    return [...row.querySelectorAll(ACTION_SELECTOR)]
      .find(el => isExamButton(el) && isEnabled(el)) || null;
  }

  function pauseAutomaticFlow() {
    manualPaused = true;
    clearHenanAutomationResume();
    clearHenanStreamResume();
    invalidatePlaybackAttempts('人工或异常暂停');
    // 4.3：暂停优先级最高。清掉所有已经排队但尚未执行的切课动作。
    clearPendingFlowTimers();
    clearExamConfirmTimer();
    clearExamSubmitDelay();
    stopCourseScrollTest();
    if (courseVideoLoad) courseVideoLoad.cancelled = true;

    if (sliderResumeTimer) {
      clearTimeout(sliderResumeTimer);
      sliderResumeTimer = null;
    }

    if (examEnterResetTimer) {
      clearTimeout(examEnterResetTimer);
      examEnterResetTimer = null;
    }
    if (!isExamPage()) enteringExam = false;

    if (currentVideo && !currentVideo.paused && !currentVideo.ended) {
      currentVideo.pause();
    }
    syncBackgroundKeepalive('自动流程暂停');
    updatePauseControl();
  }

  function showCourseWarningStatus() {
    const text = '检测到学习异常，自动流程已暂停\n请先处理网页提示，再点击此状态确认继续';
    if (isExamPage()) showExamStatus(text, '#c0392b');
    else showCourseStatus(text, '#c0392b');
  }

  function pauseForCourseWarning(reason, video = currentVideo) {
    if (!automationStarted || anomalyDiagnostic.guardActive || (video && video !== currentVideo)) return false;
    anomalyDiagnostic.guardActive = true;
    anomalyDiagnostic.guardReason = reason;
    anomalyDiagnostic.guardAt = new Date().toISOString();
    anomalyDiagnostic.guardTriggers++;
    recordPlaybackDiagnostic('异常警告自动暂停', video, { warningReason: reason, lastProgressRequestAt: progressReportDiagnostic.lastRequestAt,
      lastProgressResponseAt: progressReportDiagnostic.lastResponseAt, ...recentForwardSeekContext(video) });
    pauseAutomaticFlow();
    showCourseWarningStatus();
    return true;
  }

  function ensureCourseWarningPaused(state = readDiagnosticPopupState()) {
    if (state.learningRestrictionVisible) pauseForCourseWarning('网页学习异常或封禁提示');
    return anomalyDiagnostic.guardActive;
  }

  function acknowledgeCourseWarning(event) {
    ensureCourseWarningPaused();
    if (!anomalyDiagnostic.guardActive) return true;
    const state = readDiagnosticPopupState();
    if (!event?.isTrusted || state.learningRestrictionPresent) {
      recordPlaybackDiagnostic('异常暂停继续被拒绝', currentVideo, {
        trustedUserAction: !!event?.isTrusted, warningStillPresent: state.fastForwardWarningPresent,
        restrictionStillPresent: state.learningRestrictionPresent
      });
      showCourseWarningStatus();
      return false;
    }
    anomalyDiagnostic.guardActive = false;
    anomalyDiagnostic.acknowledgements++;
    anomalyDiagnostic.lastAcknowledgedAt = new Date().toISOString();
    recordPlaybackDiagnostic('人工确认异常后继续');
    return true;
  }

  function updatePauseControl() {
    const action = anomalyDiagnostic.guardActive ? '处理后点击继续' : !automationStarted ? '点击开始' :
      manualPaused ? '点击继续' : courseVideoLoad?.exhausted ? '点击重试本节' : '点击暂停';
    for (const box of [courseStatusBox, examStatusBox]) {
      if (!box) continue;
      if (box.dataset.action !== action) box.dataset.action = action;
      if (box.title !== action) box.title = action;
      const label = (box.textContent || '运行状态') + '，' + action;
      if (box.getAttribute('aria-label') !== label) box.setAttribute('aria-label', label);
    }
  }
  function toggleAutomationFromStatus(event) {
    if (syncCourseScope()) return;
    if (courseChangePending && !isExamPage()) {
      if (!activeCoursePageKey || !event?.isTrusted || !acknowledgeCourseWarning(event)) return;
      courseChangePending = false;
      startCourseAutomation(null);
      return;
    }
    if (!automationStarted) {
      if (!isExamPage() && acknowledgeCourseWarning(event)) startCourseAutomation(currentVideo);
      return;
    }

      if (!acknowledgeCourseWarning(event)) return;
      if (event?.isTrusted && !manualPaused && courseVideoLoad?.exhausted && !isExamPage()) {
        retryCourseVideoLoad(courseVideoLoad, true);
        return;
      }
      manualPaused = !manualPaused;

      if (manualPaused) {
        pauseAutomaticFlow();

        if (isExamPage()) {
          showExamStatus('自动测试已暂停\n点击此状态继续', '#666');
        } else {
          showCourseStatus('自动测试已暂停\n点击此状态继续', '#666');
        }
      } else {
        const wasCourseCompleted = courseCompletionNotified;
        courseCompletionNotified = false;

        if (isExamPage()) {
          showExamStatus('自动测试已恢复\n继续考试流程…', '#1677ff');
          requestExamFlow('手动恢复考试');
        } else if (courseVideoLoad) {
          retryCourseVideoLoad(courseVideoLoad, true);
        } else if (wasCourseCompleted) {
          // 4.6：课程全部完成后若用户手动点“继续”，也先重新扫描，
          // 不允许直接把最后一个已学习视频再次播放。
          startupCourseCheckPending = true;
          showCourseStatus('正在重新检查课程状态…', '#722ed1');

          scheduleFlowTimeout(() => {
            if (!manualPaused && !isExamPage()) {
              startDirectCourseScrollTest();
            }
          }, 100);
        } else if (
          currentVideo &&
          currentVideo.isConnected &&
          !currentVideo.ended
        ) {
          syncCourseVolumeBySlider(currentVideo);
          const video = currentVideo;
          requestVideoPlay(video, () => canSetCourseAudio(video), '人工继续').catch(() => {});
          showCourseStatus('自动测试已恢复\n正在继续播放…', '#1677ff');
        } else {
          startupCourseCheckPending = true;
          showCourseStatus('自动测试已恢复\n正在继续检查…', '#1677ff');
        }
      }

      syncBackgroundKeepalive('手动暂停或恢复');
      updatePauseControl();
  }
  function createPauseControl() {
    const box = isExamPage() ? createExamStatusBox() : createCourseStatusBox();
    updatePauseControl();
    return box;
  }

  function createCourseStatusBox() {
    if (courseStatusBox?.isConnected || !document.body || isExamPage()) {
      return courseStatusBox;
    }

    courseStatusBox = document.createElement('button');
    courseStatusColor = '';
    courseStatusClickable = null;
    courseStatusBox.type = 'button';

    Object.assign(courseStatusBox.style, {
      position: 'fixed',
      right: '22px',
      top: '50%',
      transform: 'translateY(-50%)',
      zIndex: '2147483647',
      minWidth: '205px',
      maxWidth: '360px',
      padding: '14px 16px',
      border: '0',
      borderRadius: '10px',
      color: '#fff',
      fontSize: '15px',
      lineHeight: '1.5',
      fontWeight: '600',
      whiteSpace: 'normal',
      boxShadow: '0 5px 18px rgba(0,0,0,.25)',
      cursor: 'pointer'
    });

    courseStatusBox.addEventListener('click', toggleAutomationFromStatus);

    mountHelperControl(courseStatusBox, '.helper-status-slot', 'helper-status');
    createPauseControl();
    return courseStatusBox;
  }

  function bindManualCoursePlayback(video) {
    if (!video?.isConnected || video.paused || video.ended) return false;
    const rows = findCourseRows().filter(courseRowRendered);
    let row = document.querySelector('.indexLeft.animat')?.closest('li[id]');
    if (!row || !rows.includes(row)) {
      const selected = rows.filter(candidate => candidate.matches?.(
        '[aria-current="true"], [aria-current="page"], [aria-selected="true"], .is-active'
      ));
      const learning = rows.filter(candidate => getCourseState(candidate) === '学习中');
      row = selected.length === 1 ? selected[0] : learning.length === 1 ? learning[0] : null;
    }
    const state = row ? getCourseState(row) : '';
    startupCourseCheckPending = false;
    continuableVideos.add(video);
    backgroundPausedVideos.delete(video);
    if (row) {
      currentCourseRow = row;
      currentCourseTitle = getCourseTitle(row);
      playingCourseBindings.set(video, { source: diagnosticSource(video), row });
      rememberCourseFlowBinding(video, row);
    } else {
      currentCourseRow = null;
      currentCourseTitle = '';
    }
    recordPlaybackDiagnostic('人工播放接入当前课程', video, { state, title: currentCourseTitle });
    syncBackgroundKeepalive('人工播放接入');
    updateCourseStatus(video);
    return true;
  }

  function startCourseAutomation(video, preserveCurrentPlayback = false) {
    if (syncCourseScope() || courseChangePending) return false;
    if (ensureCourseWarningPaused() || isExamPage()) return false;
    if (courseVideoLoad) {
      automationStarted = true;
      manualPaused = false;
      rememberHenanAutomationResume();
      createPauseControl();
      updatePauseControl();
      retryCourseVideoLoad(courseVideoLoad, true);
      return true;
    }
    if (automationStarted && !manualPaused && startupCourseCheckPending && !preserveCurrentPlayback) return false;
    if (video?.isConnected) currentVideo = video;
    invalidatePlaybackAttempts('重新启动课程扫描');
    automationStarted = true;
    manualPaused = false;
    rememberHenanAutomationResume();
    startupCourseCheckPending = true;
    syncCourseVolumeBySlider(currentVideo);
    courseCompletionNotified = false;
    awaitingExamAfterVideo = false;
    videoEndedAt = 0;
    examWaitStartedAt = 0;
    completedCourseDoneSince = 0;

    stopCourseScrollTest();
    clearPendingFlowTimers();
    createPauseControl();
    updatePauseControl();
    if (preserveCurrentPlayback && bindManualCoursePlayback(currentVideo)) return true;
    // 保留按顺序检查，防止用户启动了已完成的视频后重复学习。
    if (currentVideo && !currentVideo.paused && !currentVideo.ended) currentVideo.pause();
    showCourseStatus('自动流程已启动\n正在按顺序检查课程…', '#722ed1');
    scheduleFlowTimeout(() => {
      if (!manualPaused && !isExamPage()) startDirectCourseScrollTest();
    }, 100);
    return true;
  }

  function rememberManualPlayback(event) {
    if (!event.isTrusted || event.button > 0 || isExamPage() || enteringExam || backgroundPageHidden) return;
    const target = event.target instanceof Element ? event.target : event.target?.parentElement;
    if (!target) return;
    const player = target.closest('.by-player');
    const video = target.closest('video') || player?.querySelector('video');
    if (!video?.isConnected || (automationStarted && currentVideo && video !== currentVideo)) return;
    if (event.type === 'pointerdown' && (target !== video || !video.controls)) return;
    if (event.type === 'keydown' && (event.repeat || (target !== player && target !== video) ||
        ![' ', 'Enter', 'Spacebar'].includes(event.key))) return;
    if (target !== video && target !== player && !target.matches('.by-player__video-layer, .by-player__watermark') &&
        !target.closest('.by-player__play-btn--center, .by-player__replay-btn, button[aria-label="播放"], button[aria-label="暂停"]')) return;

    setupVideo(video);
    manualPlaybackRequests.set(video, { action: video.paused ? 'play' : 'pause', at: Date.now(),
      source: diagnosticSource(video), scope: readCoursePageKey(), epoch: playbackFlowEpoch });
  }

  function consumeManualPlayback(video, action) {
    const request = manualPlaybackRequests.get(video);
    manualPlaybackRequests.delete(video);
    return request?.action === action && video.isConnected && request.source === diagnosticSource(video) &&
      request.scope === readCoursePageKey() && request.epoch === playbackFlowEpoch &&
      Date.now() - request.at <= (action === 'pause' ? 1000 : 5000);
  }

  document.addEventListener('pointerdown', rememberManualPlayback, true);
  document.addEventListener('click', rememberManualPlayback, true);
  document.addEventListener('keydown', rememberManualPlayback, true);

  function showCourseStatus(message, color, clickable = false) {
    if (isExamPage()) return;

    const box = createCourseStatusBox();
    if (!box) return;

    if (box.textContent !== message) box.textContent = message;
    if (courseStatusColor !== color) { box.style.background = color; courseStatusColor = color; }
    if (courseStatusClickable !== clickable) {
      box.style.cursor = 'pointer';
      courseStatusClickable = clickable;
    }
    updatePauseControl();
  }

  function updateCourseStatus(video) {
    if (syncCourseScope()) return;
    if (!video?.isConnected) return;
    // 结束等待期间保持当前课程身份；列表里的旧播放器或迟到事件不能接管这一节。
    if (automationStarted && video !== currentVideo && currentVideo?.isConnected && currentCourseRow &&
        (currentVideo.ended || awaitingExamAfterVideo || videoEndedAt) && !courseVideoLoad) return;
    // 隐藏或暂停的旧播放器不能覆盖当前仍在播放的视频状态。
    if (video !== currentVideo && currentVideo?.isConnected && !currentVideo.ended &&
        (!currentVideo.paused || video.paused || video.offsetParent === null)) return;
    currentVideo = video;
    syncCourseVolumeBySlider(video);
    if (isExamPage()) return;

    if (!automationStarted) {
      showCourseStatus('点击播放器播放键\n启动自动流程', '#e85d04', true);
    } else if (manualPaused) {
      if (anomalyDiagnostic.guardActive) showCourseWarningStatus();
      else showCourseStatus(courseChangePending ? COURSE_CHANGE_MESSAGE : '自动测试已暂停\n点击此状态继续', '#666');
    } else if (enteringExam) {
      showCourseStatus('正在进入考试…', '#722ed1');
    } else if (courseVideoLoad) {
      showCourseVideoLoadStatus();
    } else if (video.paused) {
      showCourseStatus('当前正在暂停\n点击立即播放', '#e85d04', true);
    } else {
      const playingTitle = getPlayingCourseTitle(video);
      showCourseStatus(
        playingTitle ? `正在播放\n${playingTitle}` : '正在播放\n课程名称待确认',
        '#1677ff'
      );
    }
  }

  function checkNextExam(context = null) {
    if (syncCourseScope() || courseChangePending) return false;
    if (
      !automationStarted ||
      manualPaused ||
      anomalyDiagnostic.guardActive ||
      enteringExam ||
      isExamPage()
    ) return false;

    // 4.4：只有当前视频已经进入“等待考试”状态，才允许触发考试。
    if (
      !awaitingExamAfterVideo &&
      !currentVideo?.ended &&
      !videoEndedAt
    ) return false;

    context ||= resolveEndedCourseContext();
    const examButton = findNextExamButton(context);
    if (!examButton) return false;

    stopCourseScrollTest();
    clearPendingFlowTimers();

    enteringExam = true;
    courseEndDiagnostic.lastTransition = { time: new Date().toISOString(), action: 'enter-exam',
      expectedSequence: context.expectedSequence, recognizedState: context.state };
    recordPlaybackDiagnostic('结束后进入考试', currentVideo, courseEndDiagnostic.lastTransition);
    showCourseStatus('视频已完成\n正在进入考试…', '#722ed1');
    try { examButton.click(); }
    catch (error) {
      enteringExam = false;
      recordPlaybackDiagnostic('进入考试点击失败', currentVideo, { error: String(error) });
      return false;
    }

    // 点击考试按钮后若页面没有跳转，自动解除 enteringExam，避免永久卡死。
    if (examEnterResetTimer) clearTimeout(examEnterResetTimer);
    examEnterResetTimer = setTimeout(() => {
      examEnterResetTimer = null;

      if (!isExamPage() && enteringExam) {
        enteringExam = false;
        showCourseStatus('考试页面未打开\n正在重新检查…', '#e85d04');
      }
    }, 8000);

    return true;
  }

  function advanceAfterCourseWithoutExam(context = null) {
    if (syncCourseScope() || courseChangePending) return false;
    // 只有刚刚播放完的这一节明确变成“已学习”，才可判定无需考试。
    if (!currentVideo?.ended && !videoEndedAt) return false;

    if (!automationStarted || manualPaused || enteringExam || isExamPage() || anomalyDiagnostic.guardActive) return false;
    context ||= resolveEndedCourseContext();
    const row = context.row, state = context.state;
    if (state !== '已学习') {
      completedCourseDoneSince = 0;
      return false;
    }

    // 给课程状态及考试入口的异步更新留出时间，避免短暂状态误判。
    if (!completedCourseDoneSince) completedCourseDoneSince = Date.now();
    if (Date.now() - completedCourseDoneSince < 3000) return false;
    if (!row?.isConnected || row !== currentCourseRow || getCourseState(row) !== '已学习') return false;
    courseEndDiagnostic.lastTransition = { time: new Date().toISOString(), action: 'advance-without-exam',
      expectedSequence: context.expectedSequence, recognizedState: state };
    recordPlaybackDiagnostic('本节结束推进', currentVideo, courseEndDiagnostic.lastTransition);

    awaitingExamAfterVideo = false;
    videoEndedAt = 0;
    examWaitStartedAt = 0;
    completedCourseDoneSince = 0;
    currentCourseRow = null;
    currentCourseTitle = '';
    currentVideo = null;
    startupCourseCheckPending = true;

    showCourseStatus('本节已学习，无需考试\n正在顺序查找下一节…', '#1677ff');
    scheduleFlowTimeout(() => {
      if (!manualPaused && !isExamPage()) startDirectCourseScrollTest();
    }, 300);
    return true;
  }

  function setupVideo(video) {
    if (!video || video.hasAttribute(VIDEO_MARK)) return;
    video.setAttribute(VIDEO_MARK, 'true');
    for (const name of ['timeupdate', 'play', 'playing', 'pause', 'emptied', 'loadstart', 'seeking', 'seeked']) {
      video.addEventListener(name, () => {
        try { observePlaybackEvent(video, name); }
        catch (error) { console.warn('[课程助手] 播放关联诊断异常', String(error)); }
      }, true);
    }
    // 捕获阶段先于播放器的普通 timeupdate 处理器观察进度，不修改事件。
    video.addEventListener('timeupdate', () => observeDiagnosticTimeupdate(video), true);
    video.addEventListener('timeupdate', () => maybeTopUpHenanDuration(video), true);
    for (const name of ['seeking', 'seeked', 'ratechange', 'waiting', 'stalled', 'suspend', 'error', 'emptied']) {
      video.addEventListener(name, () => recordPlaybackDiagnostic('video.' + name, video), true);
    }
    video.addEventListener('error', () => {
      if (video === currentVideo) recoverHenanStream('video error');
    }, true);

    video.addEventListener('play', () => {
      syncCourseVolumeBySlider(video);
      recordPlaybackDiagnostic('video.play', video);
      const manualPlay = consumeManualPlayback(video, 'play');
      if (!automationStarted) {
        if (manualPlay && !manualPaused) {
          startCourseAutomation(video, true);
          return;
        }
        updateCourseStatus(video);
        return;
      }

      if (manualPlay && !manualPaused && startupCourseCheckPending && video === currentVideo &&
          !syncCourseScope() && !courseChangePending && !backgroundPageHidden && !enteringExam &&
          !isExamPage() && !ensureCourseWarningPaused()) {
        startCourseAutomation(video, true);
        return;
      }

      if (manualPlay && manualPaused && video === currentVideo && !syncCourseScope() && !courseChangePending &&
          !backgroundPageHidden && !enteringExam && !isExamPage() && !ensureCourseWarningPaused()) {
        if (startupCourseCheckPending || courseCompletionNotified) {
          startCourseAutomation(video, true);
          return;
        }
        manualPaused = false;
        rememberHenanAutomationResume();
        if (courseVideoLoad) courseVideoLoad.cancelled = false;
        if (COURSE_TEST_VOLUME === 0 && video.closest('.by-player') && !courseVolumeMatchesTarget(video)) video.muted = true;
        syncCourseVolumeBySlider(video);
        syncBackgroundKeepalive('播放器人工继续');
        updatePauseControl();
      }

      if (manualPaused || backgroundPageHidden || anomalyDiagnostic.guardActive) {
        video.pause();
        updateCourseStatus(video);
        return;
      }

      if (video !== currentVideo || !video.isConnected || isExamPage()) return;
      continuableVideos.add(video);
      backgroundPausedVideos.delete(video);

      // 新课程开始正常播放，清除上一轮残留的考试等待标记。
      if (!awaitingExamAfterVideo) {
        videoEndedAt = 0;
        examWaitStartedAt = 0;
        completedCourseDoneSince = 0;
      }

      // 3.9：已经找到目标课程并开始播放后，立即停止右侧课程列表扫描，
      // 避免播放过程中列表仍持续向下滚动。
      if (typeof stopCourseScrollTest === 'function') {
        stopCourseScrollTest();
      }

      updateCourseStatus(video);
      rememberCourseFlowBinding(video);
    });

    video.addEventListener('pause', () => {
      const call = diagnosticPauseCalls.get(video);
      const callAgeMs = call ? Math.max(0, diagnosticNow() - call.at) : null;
      const recentForwardedCall = callAgeMs !== null && callAgeMs <= 1000 && !call.blocked;
      playbackPauseDiagnostic.events++;
      if (video.ended) playbackPauseDiagnostic.endedEvents++;
      if (recentForwardedCall) playbackPauseDiagnostic.recentForwardedPauseCalls++;
      else playbackPauseDiagnostic.noRecentForwardedPauseCalls++;
      playbackPauseDiagnostic.lastAt = new Date().toISOString();
      playbackPauseDiagnostic.lastObservedCallAgeMs = callAgeMs;
      recordPlaybackDiagnostic('video.pause真实事件', video, { pauseHasRecentForwardedCall: recentForwardedCall,
        pauseObservedCallAgeMs: callAgeMs,
        pauseRecentCallSource: recentForwardedCall ? call.source : null,
        pauseCallCorrelation: recentForwardedCall ? '1秒内有转发的pause调用，仅表示关联' :
          '没有近期转发的pause调用，不能用旧调用栈确定本次原因' });
      if (consumeManualPlayback(video, 'pause') && automationStarted && !manualPaused && video === currentVideo &&
          !video.ended && !backgroundPageHidden && !enteringExam && !isExamPage() && !syncCourseScope() && !courseChangePending) {
        pauseAutomaticFlow();
        updateCourseStatus(video);
        return;
      }
      updateCourseStatus(video);

      // 页面隐藏时播放器先执行 pause/onPause，稍后再走真实 play 事件恢复。
      if (realDocumentHidden() || document.pictureInPictureElement === video) {
        backgroundPausedVideos.add(video);
      }
      // 真实后台 pause 已发生，此时直接调用 play；不额外等待 300ms 定时器。
      // recoverBackgroundVideo 内仍核对手动暂停、切课、考试、加载和并发恢复状态。
      if (realDocumentHidden() && canRecoverBackgroundVideo(video)) {
        recoverBackgroundVideo(video);
      } else if (sliderRecoveryPending() && sliderWasVisible) {
        ensureVideoPlayingAfterSlider('滑块期间真实暂停');
      }
      scheduleBackgroundVideoRecovery(video);
    });

    video.addEventListener('ended', () => {
      rememberCourseFlowBinding(video);
      recordPlaybackDiagnostic('video.ended', video);
      if (!automationStarted || manualPaused || courseVideoLoad || video !== currentVideo ||
          !video.isConnected || !video.ended || isExamPage() || enteringExam) return;

      videoEndedAt = Date.now();
      examWaitStartedAt = videoEndedAt;
      awaitingExamAfterVideo = true;
      completedCourseDoneSince = 0;
      continuableVideos.delete(video);
      backgroundPausedVideos.delete(video);

      stopCourseScrollTest();
      clearPendingFlowTimers();
      showCourseStatus('视频播放完成\n等待进入考试…', '#722ed1');

      scheduleFlowTimeout(() => {
        if (!manualPaused && !isExamPage()) {
          checkNextExam();
        }
      }, 500);
    });

    video.addEventListener('volumechange', () => {
      syncCourseVolumeBySlider(video);
      recordPlaybackDiagnostic('volumechange', video);
    });
    video.addEventListener('playing', () => {
      syncCourseVolumeBySlider(video);
      recordPlaybackDiagnostic('video.playing', video);
      finishCourseVideoLoad(video);
      updateCourseStatus(video);
    });
    video.addEventListener('canplay', () => {
      if (courseVideoLoad?.video === video) handleCourseVideoLoad();
    });
    video.addEventListener('enterpictureinpicture', () => {
      recordPlaybackDiagnostic('video.enterpictureinpicture', video);
      scheduleBackgroundVideoRecovery(video);
    });
    video.addEventListener('leavepictureinpicture', () => {
      recordPlaybackDiagnostic('video.leavepictureinpicture', video);
      scheduleBackgroundVideoRecovery(video);
    });

    updateCourseStatus(video);
  }

  function canContinueCourseFlow(video, allowSliderRecovery = false) {
    return !!(
      automationStarted && !manualPaused && !backgroundPageHidden && !enteringExam && !isExamPage() &&
      !startupCourseCheckPending && !courseStateChecking && !courseScrollTimer &&
      !courseVideoLoad && !videoEndedAt && !awaitingExamAfterVideo &&
      (allowSliderRecovery || !sliderRecoveryPending()) &&
      video && video === currentVideo && video.tagName === 'VIDEO' && video.isConnected &&
      continuableVideos.has(video) && !video.ended
    );
  }

  function canRecoverBackgroundVideo(video) {
    return !!(
      canContinueCourseFlow(video) && video.paused &&
      (realDocumentHidden() || document.pictureInPictureElement === video || backgroundPausedVideos.has(video))
    );
  }

  async function recoverCurrentCourseVideo(video, reason, allowSliderRecovery = false) {
    if (ensureCourseWarningPaused()) return;
    if (!canContinueCourseFlow(video, allowSliderRecovery) || !video.paused || video.readyState < 2 || video.error) return;
    const state = playbackMediaState(video), epoch = playbackFlowEpoch;
    if (backgroundPlayPending.has(video)) return;
    const lastAttempt = backgroundLastAttempt.get(video);
    if (lastAttempt !== undefined && Date.now() - lastAttempt < 2000) return;
    const recovery = { state, epoch };
    backgroundPlayPending.set(video, recovery);
    const current = () => playbackMediaStates.get(video) === state && diagnosticSource(video) === state.source &&
      epoch === playbackFlowEpoch && canContinueCourseFlow(video, allowSliderRecovery);
    try {
      syncCourseVolumeBySlider(video);
      recordPlaybackDiagnostic('课程恢复尝试', video, { recoveryReason: reason, sourceId: state.id });
      await requestVideoPlay(video, current, reason);
      if (!current()) {
        recordPlaybackDiagnostic('课程恢复已取消', video, { recoveryReason: reason }); return;
      }
      if (video.isConnected && !video.paused && !video.ended) {
        backgroundLastAttempt.delete(video); backgroundPausedVideos.delete(video);
        recordPlaybackDiagnostic('课程恢复成功', video, { recoveryReason: reason });
        updateCourseStatus(video);
      } else {
        backgroundLastAttempt.set(video, Date.now());
        recordPlaybackDiagnostic('课程恢复未进入播放', video, { recoveryReason: reason });
      }
    } catch (error) {
      if (!current() || error?.name === 'CoursePlayCancelledError') {
        recordPlaybackDiagnostic('课程恢复已取消', video, { recoveryReason: reason, error: String(error) }); return;
      }
      backgroundLastAttempt.set(video, Date.now());
      recordPlaybackDiagnostic('课程恢复失败', video, { recoveryReason: reason, error: String(error), errorName: error?.name });
      showCourseStatus('播放恢复未成功\n请返回页面点击播放', '#e85d04');
      console.warn('[课程助手] 课程播放恢复失败', error);
    } finally {
      if (backgroundPlayPending.get(video) === recovery) backgroundPlayPending.delete(video);
    }
  }

  function recoverBackgroundVideo(video) {
    if (!canRecoverBackgroundVideo(video)) return;
    return recoverCurrentCourseVideo(video, '后台或页面恢复');
  }

  function scheduleBackgroundVideoRecovery(video) {
    if (!canRecoverBackgroundVideo(video) || backgroundResumeTimer !== null) return;
    backgroundResumeTimer = setTimeout(() => {
      backgroundResumeTimer = null;
      recoverBackgroundVideo(video);
    }, 300);
  }

  function handleLifecycleResume(type, event) {
    const freezeElapsedMs = diagnosticLifecycleFreezeAt === null ? null : diagnosticNow() - diagnosticLifecycleFreezeAt;
    diagnosticLifecycleFreezeAt = null;
    lifecycleDiagnostic.resumeCount++;
    lifecycleDiagnostic.lastResumeAt = new Date().toISOString();
    handleAntiFreezeLifecycle('resume', event);
    recordPlaybackDiagnostic(type, currentVideo, { freezeElapsedMs, persisted: !!event?.persisted });
    syncBackgroundKeepalive(type);
    // 不因缺少视频而跳过考试/切课恢复；统一调度由状态机决定优先级。
    scheduleLifecycleRecheck(type);
    const video = currentVideo;
    if (!video?.paused || video.ended || !continuableVideos.has(video)) return;
    // 页面恢复到可见状态时也允许检查；仍由原有函数核对手动暂停、考试、切课和加载锁。
    backgroundPausedVideos.add(video);
    recoverBackgroundVideo(video);
    scheduleBackgroundVideoRecovery(video);
  }

  document.addEventListener('freeze', event => {
    if (event.isTrusted === true) playbackLastTrustedFreezeAt = diagnosticNow();
    handleAntiFreezeLifecycle('freeze', event);
    recordPlaybackDiagnostic('保活冻结组合快照', currentVideo, { trustedLifecycleEvent: event.isTrusted === true, antiFreezeSnapshot: antiFreezeSnapshot() });
    diagnosticLifecycleFreezeAt = diagnosticNow();
    lifecycleDiagnostic.freezeCount++;
    lifecycleDiagnostic.lastFreezeAt = new Date().toISOString();
    saveLifecycleCheckpoint('freeze');
    recordPlaybackDiagnostic('页面freeze');
    // 冻结状态无法运行定时任务，不在这里创建保活循环。
  }, true);
  document.addEventListener('resume', event => handleLifecycleResume('页面resume', event), true);
  window.addEventListener('pagehide', event => {
    backgroundPageHidden = true;
    invalidatePlaybackAttempts('pagehide');
    clearPendingFlowTimers();
    stopCourseScrollTest(); clearExamConfirmTimer();
    if (sliderResumeTimer !== null) { clearTimeout(sliderResumeTimer); sliderResumeTimer = null; }
    updateBackgroundTitle();
    disposeAntiFreezeModules('离开页面');
    saveLifecycleCheckpoint('pagehide');
    recordPlaybackDiagnostic('页面pagehide', currentVideo, { persisted: !!event.persisted });
  }, true);
  window.addEventListener('pageshow', event => {
    backgroundPageHidden = false;
    syncBackgroundKeepalive('pageshow');
    if (event.persisted) handleLifecycleResume('页面pageshow缓存恢复', event);
    else recordPlaybackDiagnostic('页面pageshow', currentVideo, { persisted: false });
  }, true);

  // 捕获真实状态后再阻止网页的隐藏回调；脚本恢复不依赖伪装后的属性。
  document.addEventListener('visibilitychange', event => {
    playbackLastVisibilityAt = diagnosticNow();
    if (currentVideo) playbackMediaState(currentVideo).sample = null;
    syncBackgroundKeepalive('真实可见性变化');
    if (realDocumentHidden()) saveLifecycleCheckpoint('hidden');
    recordPlaybackDiagnostic('visibilitychange');
    if (isExamPage()) requestExamFlow('页面可见性变化');
    const video = currentVideo;
    if (video && realDocumentHidden() && continuableVideos.has(video)) {
      backgroundPausedVideos.add(video);
    } else if (video && !video.paused) {
      backgroundPausedVideos.delete(video);
    }
    scheduleBackgroundVideoRecovery(video);
    if (!realDocumentHidden()) scheduleLifecycleRecheck('visibilitychange可见');
    if (realDocumentHidden() && protectCourseVisibility() &&
        visibilityProtectionHooks.hidden && visibilityProtectionHooks.visibilityState) {
      event.stopImmediatePropagation();
      recordPlaybackDiagnostic('已保护网页可见性', video);
    }
  }, true);

  window.addEventListener('focus', event => {
    if (event.target === window || event.target === document) scheduleLifecycleRecheck('窗口重新获得焦点');
  }, true);

  window.addEventListener('blur', event => {
    // 不拦截输入框等元素失焦；课程与已启动考试保护均遵守手动暂停。
    if ((event.target === window || event.target === document) && protectCourseVisibility()) {
      recordPlaybackDiagnostic('已保护窗口失焦', currentVideo);
      event.stopImmediatePropagation();
      scheduleBackgroundVideoRecovery(currentVideo);
    }
  }, true);

  function resetExamStateAfterReturn() {
    clearExamConfirmTimer();
    clearExamSubmitDelay();
    examStartConfirmedButtons = new WeakSet();
    examSubmitConfirmedButtons = new WeakSet();
    examAnswerReviewConfirmedButtons = new WeakSet();
    examFeedbackReturnButtons = new WeakSet();
    examFlowLastState = '';
    lastAdvanceAt = 0;
    courseVideoLoad = null;
    enteringExam = false;
    submitted = false;
    examSubmitSucceeded = false;
    advancing = false;
    lastPage = '';
    questions = [];
    answeredPages.clear();
    videoEndedAt = 0;
    examWaitStartedAt = 0;
    awaitingExamAfterVideo = false;
    completedCourseDoneSince = 0;
    currentCourseRow = null;
    currentCourseTitle = '';
    courseCompletionNotified = false;
    startupCourseCheckPending = false;

    if (examEnterResetTimer) {
      clearTimeout(examEnterResetTimer);
      examEnterResetTimer = null;
    }

    clearPendingFlowTimers();
    stopCourseScrollTest();
  }

  function getSequentialCourseAction(row) {
    if (!row) return null;

    const state = getCourseState(row);

    if (state === '待考试') {
      return { type: 'exam', row, state };
    }

    if (state === '学习中' || state === '未学习') {
      return { type: 'study', row, state };
    }

    if (state === '已学习') {
      return { type: 'done', row, state };
    }

    // 无法准确识别就停住，绝不越过这一节。
    return { type: 'unknown', row, state };
  }


  function enterExamFromCourseRow(row) {
    if (syncCourseScope() || courseChangePending || !activeCoursePageKey) return false;
    if (!row || manualPaused || backgroundPageHidden || isExamPage()) return false;
    if (getCourseState(row) !== '待考试') return false;

    const selector = 'button, a, [role="button"], .el-button, .ant-btn';
    const button = [...row.querySelectorAll(selector)]
      .find(el => /进入考试|去考试|开始考试/.test(textOf(el)) && isEnabled(el));

    if (!button) return false;

    currentCourseRow = row;
    completedCourseDoneSince = 0;
    startupCourseCheckPending = false;
    awaitingExamAfterVideo = true;
    videoEndedAt = Date.now();
    examWaitStartedAt = videoEndedAt;

    stopCourseScrollTest();
    clearPendingFlowTimers();

    enteringExam = true;
    showCourseStatus('当前顺序课程：待考试\n正在进入考试…', '#722ed1');
    try { button.click(); }
    catch (error) {
      enteringExam = false;
      recordPlaybackDiagnostic('进入考试点击失败', currentVideo, { error: String(error) });
      return false;
    }

    if (examEnterResetTimer) clearTimeout(examEnterResetTimer);
    examEnterResetTimer = setTimeout(() => {
      examEnterResetTimer = null;
      if (!isExamPage() && enteringExam) {
        enteringExam = false;
        awaitingExamAfterVideo = false;
        videoEndedAt = 0;
        startupCourseCheckPending = true;
        showCourseStatus('考试页面未打开\n重新从第一节顺序检查…', '#e85d04');
        scheduleFlowTimeout(() => {
          if (!manualPaused && !isExamPage()) startDirectCourseScrollTest();
        }, 500);
      }
    }, 8000);

    return true;
  }

  function cleanCourseTitle(text) {
    return String(text || '')
      .split(/\n+/)
      .map(line => line
        .replace(/待考试|学习中|未学习|已学习/g, '')
        .replace(/\d{1,2}:\d{2}:\d{2}/g, '')
        .replace(/进入考试|去考试|开始考试/g, '')
        .replace(/\s+/g, ' ')
        .trim()
      )
      .filter(line => line.length >= 2 && line.length <= 160 && !/^\d+$/.test(line));
  }

  function getCourseTitle(row) {
    if (!row) return '';

    const preferred = [
      ...row.querySelectorAll(
        '.title, [class*="title"], [class*="course-name"], [class*="courseName"], h1, h2, h3, h4'
      )
    ];

    let longest = '';
    for (const el of preferred) {
      for (const title of cleanCourseTitle(el.textContent)) {
        if (title.length > longest.length) longest = title;
      }
    }
    if (longest) return longest;
    for (const title of cleanCourseTitle(row.innerText || row.textContent)) {
      if (title.length > longest.length) longest = title;
    }
    return longest;
  }

  function getCourseState(row) {
    if (!row) return '';

    // 单次遍历选择尺寸最小的精确状态标签，避免创建中间数组和完整排序。
    let bestState = '';
    let bestArea = Infinity;
    let exactLabels = 0, conflictingStates = false;

    for (const el of row.querySelectorAll(STATUS_NODE_SELECTOR)) {
      const text = (el.textContent || '').replace(/\s+/g, '');
      if (!STATUS_WORD_SET.has(text)) continue;

      exactLabels++;
      const rect = el.getBoundingClientRect();
      if (courseStateLabelHiddenReason(el, rect)) continue;
      if (bestState && bestState !== text) conflictingStates = true;
      const area = rect.width * rect.height;
      if (area < bestArea) {
        bestArea = area;
        bestState = text;
      }
    }

    if (conflictingStates) return '';
    if (bestState) return bestState;
    if (exactLabels) return ''; // 不用隐藏旧标签的文本作为兜底完成依据。

    // 兜底只允许整行出现单一明确状态；避免父容器同时包含多节课程时误判。
    const text = (row.textContent || '').replace(/\s+/g, '');
    const states = STATUS_WORDS.filter(x => text.includes(x));
    return states.length === 1 ? states[0] : '';
  }

  function getPlayingCourseTitle(video) {
    if (!video?.isConnected || isExamPage() || courseVideoLoad) return '';
    const source = diagnosticSource(video);
    const binding = playingCourseBindings.get(video);
    if (binding && binding.source !== source) playingCourseBindings.delete(video);

    const rows = findCourseRows().filter(row => row.isConnected);
    // 优先页面明确选中的独立课程卡片，其次是唯一“学习中”的卡片。
    const selected = rows.filter(row => row.matches?.(
      '[aria-current="true"], [aria-current="page"], [aria-selected="true"], .is-active'
    ));
    const learning = selected.length === 1 ? selected : rows.filter(row => getCourseState(row) === '学习中');
    const actualRow = selected.length === 1 ? selected[0] : learning.length === 1 ? learning[0] : null;
    let row = actualRow;
    if (!row && binding?.source === source && binding.row?.isConnected && rows.includes(binding.row)) {
      row = binding.row;
    }
    if (!row) return '';
    // 每次读取当前 DOM 文本，避免同一节点被重用时继续显示旧标题。
    const title = getCourseTitle(row);
    if (title) playingCourseBindings.set(video, { source, row });
    return title;
  }

  function findCourseRows(root = document) {
    const nativeRows = [...root.querySelectorAll(HENAN_LESSON_ROW)].filter(courseRowRendered);
    if (nativeRows.length) return nativeRows;
    const rows = [];
    const rowSet = new Set();
    // 缓存只存在于本次同步扫描；不跨事件保存DOM文本或尺寸。
    const texts = new Map();
    const rects = new Map();
    const stateCounts = new Map();
    const completeCards = new Map();
    const readText = node => {
      if (!texts.has(node)) texts.set(node, (node.textContent || '').replace(/\s+/g, ''));
      return texts.get(node);
    };
    const readRect = node => {
      if (!rects.has(node)) rects.set(node, node.getBoundingClientRect());
      return rects.get(node);
    };

    for (const statusEl of root.querySelectorAll(STATUS_NODE_SELECTOR)) {
      const statusText = readText(statusEl);
      if (!STATUS_WORD_SET.has(statusText)) continue;

      let node = statusEl;
      let best = null;

      for (let depth = 0; node && node !== document.body && depth < 7; depth++, node = node.parentElement) {
        const text = readText(node);
        if (!text) continue;

        if (!stateCounts.has(node)) {
          let count = 0;
          for (const word of STATUS_WORDS) if (text.includes(word)) count++;
          stateCounts.set(node, count);
        }
        const stateCount = stateCounts.get(node);
        const rect = readRect(node);

        // 独立课程卡片应只包含一个明确状态，并且具有正常课程卡片尺寸。
        if (
          rect.width >= 220 &&
          rect.height >= 55 &&
          rect.height <= 260 &&
          (stateCount === 1 || (stateCount > 1 && !!getCourseState(node)))
        ) {
          best = node;

          // 一旦容器里同时出现时长或考试按钮，基本就是完整课程卡片。
          if (!completeCards.has(node)) {
            let complete = /\d{1,2}:\d{2}:\d{2}/.test(text);
            if (!complete) {
              for (const action of node.querySelectorAll(ACTION_SELECTOR)) {
                if (isExamButton(action)) { complete = true; break; }
              }
            }
            completeCards.set(node, complete);
          }
          if (completeCards.get(node)) break;
        }
      }

      if (best && !rowSet.has(best)) {
        rowSet.add(best);
        rows.push(best);
      }
    }

    // 按页面真实位置排序，确保第1节→最后一节。
    rows.sort((a, b) => {
      const ar = readRect(a);
      const br = readRect(b);
      if (Math.abs(ar.top - br.top) > 3) return ar.top - br.top;
      return ar.left - br.left;
    });

    return rows;
  }

  function findRightCourseScroller() {
    const nativeRow = [...document.querySelectorAll(HENAN_LESSON_ROW)].find(courseRowRendered);
    if (nativeRow) return nativeRow.closest('.listRight');
    const vw = window.innerWidth || document.documentElement.clientWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    let best = null;
    let bestScore = -Infinity;

    // 单次扫描并保留最高分候选，避免排序时重复读取布局和整段文本。
    for (const el of document.querySelectorAll('div, section, aside, main, ul')) {
      if (el.offsetParent === null) continue;

      const rect = el.getBoundingClientRect();
      if (rect.width < 180 || rect.height < 180) continue;
      if (rect.right < vw * 0.55 || rect.top > vh || rect.bottom < 0) continue;
      if (el.scrollHeight <= el.clientHeight + 20) continue;

      const text = textOf(el);
      if (!STATUS_WORDS.some(word => text.includes(word)) && !text.includes('进入考试')) {
        continue;
      }

      let score = 0;
      if (rect.left > vw * 0.55) score += 100;
      if (rect.width < vw * 0.45) score += 50;
      if (el.scrollHeight > el.clientHeight + 100) score += 80;
      if (text.includes('已学习')) score += 20;
      if (text.includes('未学习')) score += 20;
      if (text.includes('进入考试')) score += 20;
      score -= Math.abs(rect.right - vw) / 20;

      if (score > bestScore) {
        best = el;
        bestScore = score;
      }
    }

    return best;
  }

  function visibleStateRowsInScroller(scroller) {
    if (!scroller) return [];

    const box = scroller.getBoundingClientRect();

    return findCourseRows(scroller).filter(row => {
      const r = row.getBoundingClientRect();
      return (
        r.bottom > box.top + 4 &&
        r.top < box.bottom - 4 &&
        r.right > box.left &&
        r.left < box.right
      );
    });
  }

  function hardScrollCourseList(scroller, top) {
    if (!scroller) return;

    const maxTop = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    const nextTop = Math.max(0, Math.min(maxTop, top));

    // 同时使用三种方式，兼容站点监听原生 scroll 事件的情况。
    scroller.scrollTop = nextTop;

    try {
      scroller.scrollTo({
        top: nextTop,
        behavior: 'auto'
      });
    } catch {}

    scroller.dispatchEvent(new Event('scroll', {
      bubbles: true
    }));
  }

  function markCurrentCourseCompleted() {
    if (courseCompletionNotified) return;

    startupCourseCheckPending = false;
    courseCompletionNotified = true;
    manualPaused = true;
    clearHenanAutomationResume();
    invalidatePlaybackAttempts('全部课程完成');
    syncBackgroundKeepalive('课程全部完成');

    clearPendingFlowTimers();
    stopCourseScrollTest();

    if (sliderResumeTimer) {
      clearTimeout(sliderResumeTimer);
      sliderResumeTimer = null;
    }

    if (currentVideo && !currentVideo.paused && !currentVideo.ended) {
      currentVideo.pause();
    }

    updatePauseControl();
    showCourseStatus('当前课程已学习完毕\n自动测试已暂停', '#52c41a');

    setTimeout(() => {
      alert('当前课程已学习完毕');
    }, 100);
  }

  function stopCourseScrollTest() {
    courseScanGeneration++;
    if (courseScrollTimer) {
      clearInterval(courseScrollTimer);
      courseScrollTimer = null;
    }

    courseScrollRounds = 0;
    courseStateChecking = false;
  }

  function describeCourseLoad(load, video, online = true) {
    if (online === false) return { code: 'BROWSER_OFFLINE', text: '浏览器报告离线，请检查网络连接' };
    if (load.notice) return { code: 'COURSE_PAGE_NOTICE', text: load.notice };
    if (load.reopenMessage) return { code: 'COURSE_REOPEN_WAIT', text: load.reopenMessage };
    if (load.rowId && !load.row?.isConnected) return { code: 'COURSE_ROW_PENDING', text: '课程列表正在更新，等待本节重新出现' };
    if (load.lastPlayErrorName === 'NotAllowedError') return { code: 'AUTOPLAY_BLOCKED', text: '浏览器阻止自动播放，请点击视频播放按钮' };
    if (!video?.isConnected) return { code: 'VIDEO_NOT_READY', text: '等待页面提供播放器' };
    if (video.error?.code === 2) return { code: 'MEDIA_NETWORK_ERROR', text: '视频网络请求失败，请检查网络后重试' };
    if (video.error?.code === 3) return { code: 'MEDIA_DECODE_ERROR', text: '视频解码失败，可尝试重新打开本节' };
    if (video.error?.code === 4) return { code: 'MEDIA_UNSUPPORTED', text: '视频资源不可用或格式不支持' };
    if (!video.currentSrc && !video.src) return { code: 'SOURCE_PENDING', text: '等待页面提供视频资源' };
    if (!courseLoadSourceReady(load, video)) return { code: 'SOURCE_SWITCH_PENDING', text:
      load.rowId && !load.row.querySelector('.indexLeft.animat') ? '等待页面选中本节' : '等待播放器切换到本节视频' };
    if (video.readyState < 2 && video.networkState === 2) return { code: 'MEDIA_BUFFERING', text: '视频正在加载，速度较慢，请稍候' };
    return { code: 'LOAD_UNCERTAIN', text: '视频尚未就绪，原因暂未确定' };
  }
  function showCourseVideoLoadStatus() {
    const load = courseVideoLoad;
    if (!load) return;
    const title = currentCourseTitle || '当前课程';
    const problem = describeCourseLoad(load, load.video || currentVideo, navigator.onLine);
    if (load.exhausted) {
      showCourseStatus(load.lastPlayErrorName === 'NotAllowedError' ? `${title}\n${problem.text}` :
        load.audioFailed ? `${title}\n播放器音量初始化未成功\n点击此处重试本节` :
        load.playExhausted ? `${title}\n视频已就绪，但启动播放未成功\n点击此处重试本节` :
        `${title}\n${problem.text}\n已停止自动重试，点击状态可重试本节`, '#e85d04', true);
    } else if (load.audioWaiting) {
      showCourseStatus(`${title}\n正在初始化播放器音量…`, '#e85d04');
    } else {
      const waited = Math.max(0, Math.floor((Date.now() - load.lastOpenAt) / 1000));
      showCourseStatus(`${title}\n${problem.text} · ${waited}s\n第 ${load.attempts}/${COURSE_LOAD_MAX_ATTEMPTS} 次尝试`, '#e85d04');
    }
  }

  function retryCourseVideoLoad(load, manual = false) {
    if (courseVideoLoad !== load || manualPaused || backgroundPageHidden || enteringExam || isExamPage() || navigator.onLine === false) return;
    // 连续点击两个启动入口也不能排队重复打开同一节。
    if (!load.cancelled && Date.now() - load.lastOpenAt < 1500) return;
    if (manual) load.attempts = 0;
    invalidatePlaybackAttempts('重新打开本节');
    load.attempts++;
    load.generation++;
    load.cancelled = false;
    load.exhausted = false;
    load.playPending = false;
    load.playAttempts = 0;
    load.playExhausted = false;
    load.audioWaiting = false;
    load.audioFailed = false;
    load.lastPlayErrorName = null;
    load.playToken = (load.playToken || 0) + 1;
    load.lastPlayAt = 0;
    load.video = null;
    load.reopenMessage = '';
    load.lastOpenAt = Date.now();
    load.notBefore = load.lastOpenAt + 1500;
    load.retryAt = load.lastOpenAt + COURSE_LOAD_TIMEOUT;
    stopCourseScrollTest();
    recordPlaybackDiagnostic('重新打开本节课程', currentVideo, { attempt: load.attempts });
    clickCourseForStateTest(load, true, manual);
    showCourseVideoLoadStatus();
  }

  function readyAtCourseStart(video) {
    if (!video?.currentSrc) return false;
    const { readyState, paused, currentTime, seeking, ended, error } = video;
    return readyState >= 2 && paused && currentTime === 0 && !seeking && !ended && !error;
  }

  function beginCourseVideoLoad(row, state, buffering = false) {
    if (syncCourseScope() || courseChangePending || !activeCoursePageKey) return;
    invalidatePlaybackAttempts('开始本节加载');
    row = row.closest('li[id]') || row;
    const rowId = row.matches(HENAN_LESSON_ROW) ? row.id : '';
    const targetHash = rowId ? '#/remoteProject/studyInterface/' + activeCoursePageKey + '/' + encodeURIComponent(rowId) : '';
    const previousVideo = rowId ? henanLessonPlayer() : (currentVideo?.isConnected ? currentVideo : document.querySelector('video'));
    const previousRow = currentCourseRow;
    const previousSource = previousVideo?.currentSrc || previousVideo?.src || '';
    const binding = previousVideo && courseFlowBindings.get(previousVideo);
    const wasBound = binding && binding.courseEpoch === courseScopeEpoch && binding.courseKey === activeCoursePageKey &&
      binding.lessonId === rowId && binding.source === diagnosticSource(previousVideo);
    const pageHash = location.hash.split('?')[0].replace(/\/$/, '');
    const durationMatch = rowId ? lessonDurationMatches(row, previousVideo) : null;
    // 初次打开页面时，平台可能已装好目标视频；用户另外选过课后不能再据此认领。
    const initialSelection = !previousRow && !binding && rowId && initialStudyHash.replace(/\/$/, '') === pageHash &&
      !!row.querySelector('.indexLeft.animat');
    const openedHere = initialSelection &&
      (pageHash === targetHash ? durationMatch !== false :
        pageHash === '#/remoteProject/studyInterface/' + activeCoursePageKey && durationMatch === true &&
        ![...document.querySelectorAll(HENAN_LESSON_ROW)].some(other => other.id !== rowId &&
          courseRowRendered(other) && lessonDurationMatches(other, previousVideo) !== false));
    const alreadyShowing = rowId && row.querySelector('.indexLeft.animat') && (wasBound || openedHere);
    stopCourseScrollTest();
    startupCourseCheckPending = false;
    awaitingExamAfterVideo = false;
    videoEndedAt = 0;
    examWaitStartedAt = 0;
    currentCourseRow = row;
    currentCourseTitle = getCourseTitle(row);
    const now = Date.now();
    courseVideoLoad = {
      row, rowId, targetHash, state, buffering, video: buffering ? previousVideo : null, attempts: 1,
      initialProjectSelection: initialSelection && !buffering && readyAtCourseStart(previousVideo) &&
        pageHash === '#/remoteProject/studyInterface/' + activeCoursePageKey,
      lastOpenAt: now, notBefore: now + (buffering ? 0 : 1500),
      retryAt: now + COURSE_LOAD_TIMEOUT, lastPlayAt: 0,
      playPending: false, exhausted: false, generation: 1, cancelled: false,
      previousVideo, previousSource, previousDurationExcludedTarget: durationMatch === false, clickedAt: 0, sourceObserved: buffering,
      requireNewSource: !buffering && !!previousSource && (rowId ? !alreadyShowing :
        previousRow !== row && (state !== '学习中' || !!previousRow))
    };
    recordPlaybackDiagnostic(buffering ? '本节等待缓冲' : '锁定本节等待加载');
    if (!buffering) clickCourseForStateTest(courseVideoLoad);
    showCourseVideoLoadStatus();
  }

  function finishCourseVideoLoad(video) {
    if (syncCourseScope() || courseChangePending) return false;
    const load = courseVideoLoad;
    if (!load || video !== load.video || Date.now() < load.notBefore || !automationStarted || manualPaused || backgroundPageHidden || load.cancelled ||
        enteringExam || isExamPage() || !video.isConnected || video.error ||
        video.paused || video.ended || video.readyState < 2 || !courseLoadSourceReady(load, video)) return false;
    courseVideoLoad = null;
    if (load.targetHash) {
      try {
        if (sessionStorage.getItem(HENAN_REOPENED_LESSON) === load.targetHash) sessionStorage.removeItem(HENAN_REOPENED_LESSON);
      } catch {}
    }
    currentVideo = video;
    playingCourseBindings.set(video, { source: diagnosticSource(video), row: load.row });
    rememberCourseFlowBinding(video, load.row);
    stopCourseScrollTest();
    recordPlaybackDiagnostic('本节加载成功', video, { attempts: load.attempts });
    updateCourseStatus(video);
    return true;
  }

  function lessonDurationMatches(row, video) {
    const label = row.querySelector('.xxjmRight p span')?.textContent.trim();
    const match = /^(?:(\d+):)?(\d{1,2}):([0-5]\d)$/.exec(label || '');
    if (!match || !Number.isFinite(video?.duration) || video.duration <= 0) return null;
    const seconds = Number(match[1] || 0) * 3600 + Number(match[2]) * 60 + Number(match[3]);
    return seconds > 0 ? Math.abs(video.duration - seconds) <= 2 : null;
  }

  function henanLessonPlayer(previousSource = '') {
    const videos = [...document.querySelectorAll('.videoLeft video')].filter(courseRowRendered);
    if (videos.length === 1) return videos[0];
    const fresh = videos.filter(video => video.currentSrc && video.currentSrc !== previousSource);
    return fresh.length === 1 ? fresh[0] : null;
  }

  function resolveCourseLoadRow(load) {
    if (!load.rowId) return load.row?.isConnected ? load.row : null;
    const matches = [...document.querySelectorAll(HENAN_LESSON_ROW + '#' + CSS.escape(load.rowId))].filter(courseRowRendered);
    if (matches.length !== 1) return null;
    if (matches[0] !== load.row) {
      load.row = currentCourseRow = matches[0];
      currentCourseTitle = getCourseTitle(load.row);
    }
    return load.row;
  }

  function readCourseLoadNotice(load) {
    if (!load.rowId || !load.row.querySelector('.indexLeft.animat')) return '';
    const notice = document.querySelector('.videoLeft .jinggaoCard');
    return courseRowRendered(notice) ? (textOf(notice).trim().slice(0, 120) || '请查看播放器内的平台提示') : '';
  }

  function courseLoadSourceReady(load, video) {
    if (!video) return false;
    const row = resolveCourseLoadRow(load);
    if (!row) return false;
    if (load.rowId) {
      if (!row.querySelector('.indexLeft.animat') || !video.currentSrc ||
          henanLessonPlayer(load.previousSource) !== video || readCourseLoadNotice(load)) return false;
      const durationMatch = lessonDurationMatches(row, video);
      load.durationMatch = durationMatch;
      // 首次挂载可由同项目的课件响应确认。切课、高亮变化或换源后不沿用这份凭据。
      load.initialIdMatch = initialLesson?.video === video && initialLesson.source === video.currentSrc &&
        initialStudyHash && initialStudyHash === location.hash.split('?')[0] ?
        initialLesson.rowId === load.rowId : null;
      if (load.initialIdMatch !== null) return load.initialIdMatch;
      if (durationMatch === false) return false;
      // 同一个播放器重连也会换地址；复用节点时，时长要能区分两节课。
      if (load.requireNewSource && video === load.previousVideo &&
          !(load.previousDurationExcludedTarget && durationMatch === true)) return false;
    }
    return !load.requireNewSource || (!!load.clickedAt && !!video.currentSrc && video.currentSrc !== load.previousSource);
  }

  function requestVideoPlay(video, canStart = () => true, reason = '其他课程入口') {
    syncCourseScope();
    let state;
    try {
      if (ensureCourseWarningPaused() || manualPaused || backgroundPageHidden || !video?.isConnected ||
          video !== currentVideo || enteringExam || isExamPage() || !canStart()) {
        throw playbackCancellation('播放请求已失效');
      }
      if (!diagnosticVideoIds.has(video)) diagnosticVideoIds.set(video, nextDiagnosticVideoId++);
      state = playbackMediaState(video);
    } catch (error) { return Promise.reject(error); }
    if (state.pending) {
      playbackAttemptDiagnostic.coalesced++;
      const token = state.pending;
      // 不改变旧请求的锁；新入口仍单独核验自己的开始条件。
      return token.promise.then(value => {
        if (!canStart()) throw playbackCancellation('合并请求的入口已失效');
        return value;
      });
    }
    const epoch = playbackFlowEpoch;
    const scopeEpoch = courseScopeEpoch;
    const record = { attemptId: nextPlaybackAttemptId++, reason, ...playbackContext(video, state),
      status: 'pending', nativeCalled: false, playEventAtMs: null, playingEventAtMs: null };
    playbackAttemptDiagnostic.attempts++; state.summary.attempts++;
    boundedPlaybackPush(playbackAttemptDiagnostic.recentAttempts, record, 160, 'attemptsDropped');
    let resolveResult, rejectResult;
    const promise = new Promise((resolve, reject) => { resolveResult = resolve; rejectResult = reject; });
    const token = { record, promise, timer: null, done: false, state, epoch };
    state.pending = state.lastAttempt = token;
    activePlaybackAttempts.add(token);
    const sameMedia = () => playbackMediaStates.get(video) === state && diagnosticSource(video) === state.source;
    const valid = () => sameMedia() && epoch === playbackFlowEpoch && scopeEpoch === courseScopeEpoch &&
      readCoursePageKey() === activeCoursePageKey && !manualPaused &&
      !backgroundPageHidden && !anomalyDiagnostic.guardActive && !enteringExam && !isExamPage() &&
      video.isConnected && currentVideo === video;
    const stopStalePlayback = () => {
      // 新请求或新媒体代次已接管时，不让旧回调暂停新播放。
      if (((sameMedia() && (state.lastAttempt === token || manualPaused || backgroundPageHidden || anomalyDiagnostic.guardActive || isExamPage())) ||
          (video === currentVideo && manualPaused)) && !video.paused && !video.ended) {
        try { video.pause(); } catch (_) {}
      }
    };
    const finish = (error = null) => {
      if (token.done) return;
      token.done = true; clearTimeout(token.timer);
      if (state.pending === token) state.pending = null;
      activePlaybackAttempts.delete(token);
      record.finishedAtMs = diagnosticNow(); record.elapsedMs = Math.max(0, record.finishedAtMs - record.at);
      record.sameMediaAtResult = sameMedia();
      record.result = playbackContext(video, state);
      if (!error) {
        record.status = 'fulfilled'; playbackAttemptDiagnostic.fulfilled++; resolveResult(); return;
      }
      record.errorName = String(error?.name || 'Error');
      // 原始错误说明保留；URL去查询参数和凭据，长文本限量。
      record.errorMessage = String(error?.message || error).slice(0, 1200);
      record.errorKind = playbackErrorKind(error);
      record.status = record.errorKind === 'cancelled' ? 'cancelled' : 'rejected';
      playbackAttemptDiagnostic[record.status]++;
      if (record.errorKind === 'timeout') playbackAttemptDiagnostic.timedOut++;
      const counts = playbackAttemptDiagnostic.attemptErrorCounts;
      counts[record.errorKind] = (counts[record.errorKind] || 0) + 1;
      if (record.status !== 'cancelled' && !playbackAttemptDiagnostic.firstFailure) playbackAttemptDiagnostic.firstFailure = record;
      const pause = state.lastPause;
      if (pause && pause.attemptId === record.attemptId && !pause.ended &&
          pause.at >= record.at && record.finishedAtMs - pause.at <= 1000 && !record.errorPauseId && /^explicit-/.test(record.errorKind)) {
        record.errorPauseId = pause.pauseId;
        setPlaybackPauseCategory(pause, record.errorKind, '同attemptId的play拒绝文本；pause后1秒内');
      }
      rejectResult(error);
    };
    token.cancel = reasonText => finish(playbackCancellation(reasonText));
    token.timer = setTimeout(() => {
      if (token.done) return;
      const error = new Error('播放请求等待超过30秒，取消本次请求'); error.name = 'CoursePlayTimeoutError';
      // 先解除pending；实际浏览器pause会中止尚未完成的原生play。
      finish(error);
      if (sameMedia() && state.lastAttempt === token) {
        try { video.pause(); } catch (_) {}
      }
    }, PLAY_REQUEST_TIMEOUT_MS);
    const settleNative = result => Promise.resolve(result).then(() => {
      record.nativeSettledAtMs = diagnosticNow(); record.nativeOutcome = 'fulfilled';
      if (token.done || !valid()) {
        stopStalePlayback(); token.cancel('播放结果已失效'); return;
      }
      finish();
    }, error => {
      record.nativeSettledAtMs = diagnosticNow(); record.nativeOutcome = 'rejected';
      if (token.done) {
        record.lateNativeErrorName = String(error?.name || 'Error');
        record.lateNativeErrorMessage = String(error?.message || error).slice(0, 1200);
        return;
      }
      if (!valid()) { token.cancel('旧媒体或停止后的播放错误'); return; }
      finish(error);
    });
    const play = (checkCourseAudio = false) => {
      try {
        if (token.done || !valid() || !canStart() || ensureCourseWarningPaused()) {
          throw playbackCancellation('播放开始前请求已失效');
        }
        if (checkCourseAudio && !courseVolumeMatchesTarget(video)) {
          // 滑块不可用时用原生静音启动，保留播放器的音量值。
          if (COURSE_TEST_VOLUME === 0 && !video.muted) video.muted = true;
          if (COURSE_TEST_VOLUME !== 0 || !video.muted) {
            const error = new Error('播放器音量尚未达到目标，暂不启动播放');
            error.name = 'CourseAudioNotReadyError'; throw error;
          }
          record.audioFallback = 'native-muted';
        }
        record.nativeCalled = true; record.nativeStartedAtMs = diagnosticNow();
        settleNative(video.play());
      } catch (error) { finish(error); }
    };
    if (!canSetCourseAudio(video) || !video.closest?.('.by-player') || courseVolumeMatchesTarget(video)) play();
    else {
      const root = video.closest('.by-player');
      if (courseVideoLoad?.video === video) courseVideoLoad.audioWaiting = true;
      recordPlaybackDiagnostic('播放等待音量初始化', video, { attemptId: record.attemptId, targetVolumePercent: COURSE_TEST_VOLUME * 100 });
      syncCourseVolumeBySlider(video).then(() => {
        if (token.done || !valid() || video.closest?.('.by-player') !== root || !canStart()) {
          throw playbackCancellation('音量初始化期间播放请求已取消');
        }
        if (courseVideoLoad?.video === video) courseVideoLoad.audioWaiting = false;
        play(true);
      }).catch(error => finish(error));
    }
    return promise;
  }

  for (const type of ['offline', 'online']) {
    window.addEventListener(type, () => { if (courseVideoLoad) handleCourseVideoLoad(); });
  }

  // 捕获新video的就绪事件，即使轮询尚未绑定该节点，也能及时启动本节。
  for (const type of ['loadedmetadata', 'loadeddata', 'canplay']) {
    document.addEventListener(type, event => {
      const video = event.target;
      if (initialLesson?.url && video?.tagName === 'VIDEO' && video.closest('.videoLeft') && video.currentSrc) {
        if (document.querySelectorAll('.videoLeft video').length === 1 &&
            (video.currentSrc.startsWith('blob:') || video.currentSrc === initialLesson.url)) {
          initialLesson = { rowId: initialLesson.rowId, video, source: video.currentSrc };
        } else initialLesson = null;
      }
      if (courseVideoLoad && video?.tagName === 'VIDEO' && video.isConnected) handleCourseVideoLoad();
    }, true);
  }

  function handleCourseVideoLoad() {
    if (syncCourseScope() || courseChangePending) return true;
    if (ensureCourseWarningPaused()) return true;
    const load = courseVideoLoad;
    if (!load) return false;
    stopCourseScrollTest();
    if (!automationStarted || manualPaused || backgroundPageHidden || load.cancelled || enteringExam || isExamPage()) return true;
    const now = Date.now();
    if (now < load.notBefore) {
      showCourseVideoLoadStatus();
      return true;
    }
    const row = resolveCourseLoadRow(load);
    const video = load.rowId ? henanLessonPlayer(load.previousSource) : (load.video?.isConnected ? load.video :
      [...document.querySelectorAll('video')].find(v => v.offsetParent !== null) || document.querySelector('video'));
    load.video = video || null;
    load.notice = row ? readCourseLoadNotice(load) : '';
    if (load.notice) {
      load.exhausted = true;
      showCourseVideoLoadStatus();
      return true;
    }
    load.sourceObserved = !!row && !!video && courseLoadSourceReady(load, video);
    if (load.initialProjectSelection && (load.sourceObserved || navigator.onLine === false ||
        !row?.querySelector('.indexLeft.animat') || !readyAtCourseStart(video) ||
        video !== load.previousVideo || video.currentSrc !== load.previousSource)) load.initialProjectSelection = false;
    if (video) {
      currentVideo = video;
      setupVideo(video);
      syncCourseVolumeBySlider(video);
      if (row && finishCourseVideoLoad(video)) return true;
      // 页面请求失败而仍保留上一节 video 时，不能把旧视频当作本节加载成功。
      if (!load.sourceObserved && !video.paused) video.pause();
    }
    const sourceReady = load.sourceObserved && video.isConnected && !video.error && !video.ended;
    const mediaReady = sourceReady && video.readyState >= 2;
    const source = video && diagnosticSource(video);
    if (video && (load.playVideo !== video || load.playSource !== source)) {
      load.playVideo = video;
      load.playSource = source;
      load.playAttempts = 0;
      load.playPending = false;
      load.playExhausted = false;
      load.audioWaiting = false;
      load.audioFailed = false;
      load.playToken = (load.playToken || 0) + 1;
    }
    const online = navigator.onLine !== false;
    const recovered = online && (load.wasOffline === true || (mediaReady && load.mediaWasReady === false));
    if (online && load.wasOffline) load.retryAt = now + COURSE_LOAD_TIMEOUT;
    load.wasOffline = !online;
    load.mediaWasReady = mediaReady;
    if (!online) {
      load.retryAt = now + COURSE_LOAD_TIMEOUT;
      showCourseVideoLoadStatus();
      return true;
    }
    if (recovered && !load.playPending &&
        ['AbortError', 'NetworkError', 'CoursePlayTimeoutError'].includes(load.lastPlayErrorName)) {
      load.exhausted = false;
      load.playExhausted = false;
      load.playAttempts = 0;
      load.lastPlayErrorName = null;
      recordPlaybackDiagnostic('本节网络或数据恢复，重新允许有限播放重试', video);
    }
    if (load.playPending && now - load.lastPlayAt >= COURSE_LOAD_TIMEOUT) {
      load.playPending = false;
      load.playToken = (load.playToken || 0) + 1;
      recordPlaybackDiagnostic('本节播放请求等待超时', video, { playAttempts: load.playAttempts });
    }
    // 后台轮询可能被延迟到一分钟一次：先处理已就绪视频，再判加载超时。
    // 加载重试已耗尽后若网络恢复，也给就绪视频有限的启动机会。
    if (sourceReady && video.readyState >= 1 && (!load.exhausted || mediaReady) &&
        !load.playExhausted && video.paused && !load.playPending &&
        (load.playAttempts || 0) < 3 && now - load.lastPlayAt >= 2000) {
      load.playPending = true;
      load.exhausted = false;
      load.playAttempts = (load.playAttempts || 0) + 1;
      load.lastPlayAt = now;
      const generation = load.generation;
      const playToken = load.playToken = (load.playToken || 0) + 1;
      const sourceAtStart = diagnosticSource(video);
      recordPlaybackDiagnostic('本节启动播放请求', video, { playAttempts: load.playAttempts });
      requestVideoPlay(video, () => courseVideoLoad === load && load.generation === generation &&
        load.playToken === playToken && !load.cancelled && !manualPaused && !enteringExam && !isExamPage() &&
        currentVideo === video && diagnosticSource(video) === sourceAtStart && courseLoadSourceReady(load, video), '初始加载').then(() => {
        if (courseVideoLoad === load && load.generation === generation && load.playToken === playToken &&
            diagnosticSource(video) === sourceAtStart) finishCourseVideoLoad(video);
      }).catch(error => {
        if (error?.name === 'CoursePlayCancelledError') return;
        if (courseVideoLoad === load && load.generation === generation && load.playToken === playToken) {
          load.audioWaiting = false;
          load.audioFailed = error?.name === 'CourseAudioNotReadyError';
          load.lastPlayErrorName = String(error?.name || 'Other');
          // 音量同步有5秒失败限频，重试须错开该窗口，避免2秒轮询耗尽次数。
          if (load.audioFailed) load.lastPlayAt = Date.now() + 3000;
          recordPlaybackDiagnostic('本节加载播放失败', video, { error: String(error), errorName: error?.name, playAttempts: load.playAttempts });
        }
      }).finally(() => {
        if (courseVideoLoad === load && load.generation === generation && load.playToken === playToken) load.playPending = false;
      });
      if (courseVideoLoad === load) showCourseVideoLoadStatus();
      return true;
    }
    if (mediaReady) {
      if (!load.playPending && (load.playAttempts || 0) >= 3 && !load.playExhausted) {
        load.exhausted = true;
        load.playExhausted = true;
        recordPlaybackDiagnostic('本节已就绪但播放重试用尽', video, { playAttempts: load.playAttempts });
      }
      showCourseVideoLoadStatus();
      return true;
    }
    // 初次打开项目时，重复点击已高亮的行不会换源。播放器持续就绪却停在起点时，
    // 沿用原有的一次性章节重开，不能凭高亮把归属不明的视频当成本节。
    const stalledAtStart = load.initialProjectSelection && load.attempts === 1 && initialStudyHash &&
      initialStudyHash === location.hash.split('?')[0] && now - load.lastOpenAt >= 4000;
    if (!load.exhausted && (now >= load.retryAt || stalledAtStart)) {
      if (load.attempts < COURSE_LOAD_MAX_ATTEMPTS) retryCourseVideoLoad(load);
      else {
        load.exhausted = true;
        recordPlaybackDiagnostic('本节加载重试用尽', video);
      }
    }
    showCourseVideoLoadStatus();
    return true;
  }

  function startDirectCourseScrollTest() {
    if (syncCourseScope() || courseChangePending || !activeCoursePageKey) return;
    if (
      !automationStarted ||
      manualPaused ||
      awaitingExamAfterVideo ||
      isExamPage() ||
      enteringExam ||
      courseScrollTimer ||
      courseVideoLoad
    ) return;

    // 4.6：正常运行时，视频播放中不扫描。
    // 但“刚点击立即播放”的首次状态检查必须优先执行，
    // 不能被页面原本正在播放的已学习视频挡住。
    if (
      !startupCourseCheckPending &&
      currentVideo &&
      currentVideo.isConnected &&
      !currentVideo.paused &&
      !currentVideo.ended &&
      currentVideo.readyState >= 2
    ) {
      stopCourseScrollTest();
      return;
    }

    const scroller = findRightCourseScroller();
    if (!scroller) {
      showCourseStatus('未识别到右侧课程滚动区\n等待页面加载…', '#e85d04');
      return;
    }

    const scanGeneration = ++courseScanGeneration;
    courseStateChecking = true;
    courseScrollRounds = 0;
    courseScanSawRows = false;
    courseScanFoundPending = false;
    courseScanFoundExam = false;

    // 4.8：从第一节到最后一节严格按顺序扫描。
    // 只处理第一节未完成课程；同一节内部：待考试 > 学习中 > 未学习。
    hardScrollCourseList(scroller, 0);

    showCourseStatus(
      '正在按顺序检查课程\n待考试→学习中→未学习，绝不跳节…',
      '#722ed1'
    );

    const runOneRound = () => {
      if (syncCourseScope() || courseChangePending) return;
      if (scanGeneration !== courseScanGeneration) return;
      if (
        !automationStarted ||
        manualPaused ||
        isExamPage() ||
        enteringExam ||
        courseVideoLoad
      ) {
        stopCourseScrollTest();
        return;
      }

      // 找到目标课程并真正开始播放后才停止扫描。
      // 首次启动检查期间，不允许旧的已学习视频阻止课程状态判断。
      if (
        !startupCourseCheckPending &&
        currentVideo &&
        currentVideo.isConnected &&
        !currentVideo.paused &&
        !currentVideo.ended &&
        currentVideo.readyState >= 2
      ) {
        stopCourseScrollTest();
        return;
      }

      courseScrollRounds++;

      const rows = visibleStateRowsInScroller(scroller);

      if (rows.length) courseScanSawRows = true;

      // 4.8：严格按照页面课程顺序逐行检查。
      // 当前可见区域中，前面的“已学习且无需考试”可以越过；
      // 一旦遇到第一节未完成课程，就立即停止，绝不检查后面的课程。
      let target = null;
      let targetAction = null;

      for (const row of rows) {
        const action = getSequentialCourseAction(row);

        if (!action) continue;

        if (action.type === 'done') {
          continue;
        }

        if (action.type === 'unknown') {
          showCourseStatus(
            '前方课程状态无法识别\n为防止跳节已停止推进',
            '#e85d04'
          );
          stopCourseScrollTest();
          return;
        }

        target = row;
        targetAction = action;
        break;
      }

      if (targetAction?.type === 'exam') {
        courseScanFoundExam = true;
        courseCompletionNotified = false;
        startupCourseCheckPending = false;

        scrollCourseRowIntoView(target);

        scheduleFlowTimeout(() => {
          if (manualPaused || isExamPage()) {
            stopCourseScrollTest();
            return;
          }

          if (!enterExamFromCourseRow(target)) {
            showCourseStatus(
              '当前顺序课程待考试\n等待考试按钮可用…',
              '#e85d04'
            );
            stopCourseScrollTest();
          }
        }, 300);

        return;
      }

      if (targetAction?.type === 'study') {
        courseScanFoundPending = true;
        courseCompletionNotified = false;
        // 找到第一节待学习课程就停止扫描，加载失败也保持本节锁定。
        beginCourseVideoLoad(target, targetAction.state);
        return;
      }

      // 当前可见课程全是“已学习”：直接改变右侧列表自己的 scrollTop。
      const before = scroller.scrollTop;
      const maxTop = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      const step = Math.max(120, Math.floor(scroller.clientHeight * 0.65));
      const after = Math.min(maxTop, before + step);

      if (after > before + 2) {
        hardScrollCourseList(scroller, after);
        showCourseStatus(
          `当前可见课程均已学习\n正在向下滚动查找… ${courseScrollRounds}`,
          '#722ed1'
        );
        return;
      }

      // 4.5：从顶部扫描到底，整轮都没有“学习中/未学习”，
      // 才确认所有节均为“已学习”。
      if (
        courseScanSawRows &&
        !courseScanFoundPending &&
        !courseScanFoundExam
      ) {
        markCurrentCourseCompleted();
        return;
      }

      showCourseStatus('已扫描到课程列表底部\n未能确认课程全部完成', '#e85d04');
      stopCourseScrollTest();
    };

    runOneRound();

    if (!courseScrollTimer && courseStateChecking) {
      courseScrollTimer = setInterval(runOneRound, 700);
    }
  }

  function findScrollableParent(el) {
    let parent = el?.parentElement;

    while (parent && parent !== document.body) {
      const style = getComputedStyle(parent);
      const overflowY = style.overflowY;

      if (
        /(auto|scroll|overlay)/.test(overflowY) &&
        parent.scrollHeight > parent.clientHeight + 5
      ) {
        return parent;
      }

      parent = parent.parentElement;
    }

    return document.scrollingElement || document.documentElement;
  }

  function scrollCourseRowIntoView(row) {
    if (!row) return;

    const scroller = findScrollableParent(row);

    if (
      scroller === document.scrollingElement ||
      scroller === document.documentElement ||
      scroller === document.body
    ) {
      row.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
      return;
    }

    const rowRect = row.getBoundingClientRect();
    const boxRect = scroller.getBoundingClientRect();

    const targetTop =
      scroller.scrollTop +
      (rowRect.top - boxRect.top) -
      (scroller.clientHeight / 2) +
      (rowRect.height / 2);

    scroller.scrollTo({
      top: Math.max(0, targetTop),
      behavior: 'smooth'
    });
  }

  function clickCourseForStateTest(load, retry = false, manual = false) {
    const { generation, state } = load;
    completedCourseDoneSince = 0;
    const firstRow = resolveCourseLoadRow(load);
    if (firstRow) scrollCourseRowIntoView(firstRow);

    showCourseStatus(
      `课程状态：${state}\n正在定位本节课程…`,
      state === '学习中' ? '#1677ff' : '#722ed1'
    );

    scheduleFlowTimeout(() => {
      if (courseVideoLoad !== load || load.generation !== generation || load.cancelled || manualPaused ||
          !automationStarted || courseChangePending || enteringExam || isExamPage() ||
          navigator.onLine === false || ensureCourseWarningPaused()) return;
      const row = resolveCourseLoadRow(load);
      if (!row) return;
      load.notice = readCourseLoadNotice(load);
      if (load.notice) { load.exhausted = true; showCourseVideoLoadStatus(); return; }
      if (retry && !load.buffering && load.rowId && row.querySelector('.indexLeft.animat')) {
        const video = henanLessonPlayer(load.previousSource);
        if (video && !video.error && !video.ended && courseLoadSourceReady(load, video) &&
            (!manual || video.readyState >= 2)) {
          handleCourseVideoLoad();
          return;
        }
        // 平台忽略对已选行的重复点击，通过本项目的章节地址重新打开一次。
        load.exhausted = true;
        try {
          if (!manual && sessionStorage.getItem(HENAN_REOPENED_LESSON) === load.targetHash) {
            load.reopenMessage = '本节已重新打开一次，播放器仍未就绪';
          } else if (rememberHenanAutomationResume()) {
            sessionStorage.setItem(HENAN_REOPENED_LESSON, load.targetHash);
            if (location.hash !== load.targetHash) history.replaceState(history.state, '', load.targetHash);
            recordPlaybackDiagnostic('重新打开已选本节', video, { attempt: load.attempts });
            location.reload();
            return;
          }
        } catch {}
        if (!load.reopenMessage) load.reopenMessage = '无法保存本节重开状态，请手动刷新本节';
        showCourseVideoLoadStatus();
        return;
      }
      load.clickedAt = Date.now();
      recordPlaybackDiagnostic('点击目标课程行', currentVideo, { attempt: load.attempts });
      row.click();

      showCourseStatus(
        `已到达课程：${state}\n正在打开视频…`,
        state === '学习中' ? '#1677ff' : '#722ed1'
      );
    }, 450);

    return true;
  }

  // 4.3：已移除 3.6/3.7 的旧课程推进状态机，统一使用右侧列表直接扫描逻辑。

  function scanCoursePage() {
    if (syncCourseScope()) return;
    if (backgroundPageHidden) return;
    ensureCourseWarningPaused();
    syncExamSession();
    // 4.3 优先级：
    // 手动暂停 > 考试页 > 考试返回 > 视频结束/进入考试 >
    // 滑块临时恢复 > 正常播放 > 课程列表扫描。

    if (isExamPage()) {
      if (courseVideoLoad) {
        courseVideoLoad = null;
        clearPendingFlowTimers();
        stopCourseScrollTest();
      }
      wasExamPage = true;
      removeCourseStatusBox();

      // 5.2：人工直接进入考试时自动开启考试流程。
      startAutomationFromDirectExam();
      requestExamFlow('考试页面扫描');

      // 4.3：考试页也保留暂停按钮，允许暂停自动答题/翻页/交卷。
      if (automationStarted) createPauseControl();
      return;
    }

    removeExamStatusBox();
    if (automationStarted) createPauseControl();
    document.querySelectorAll('video').forEach(setupVideo);
    if (!automationStarted && resumeHenanStreamAfterReload()) return;
    if (!automationStarted && resumeHenanAutomationAfterReload()) return;

    if (automationStarted && manualPaused) {
      stopCourseScrollTest();

      if (currentVideo && !currentVideo.paused && !currentVideo.ended) {
        currentVideo.pause();
      }

      if (anomalyDiagnostic.guardActive) showCourseWarningStatus();
      else showCourseStatus(courseChangePending ? COURSE_CHANGE_MESSAGE : '自动测试已暂停\n点击此状态继续', '#666');
      return;
    }

    // 考试完成返回课程页：先彻底清理考试状态，再找下一节。
    if (automationStarted && wasExamPage) {
      wasExamPage = false;
      resetExamStateAfterReturn();
      // 刚返回时旧视频可能已断开；立即保持选课阶段，而非等500ms后才设置。
      startupCourseCheckPending = true;

      scheduleFlowTimeout(() => {
        if (!manualPaused && !isExamPage()) {
          // 4.8：考试完成后重新从第一节开始确认顺序，
          // 不直接跳到“下一节未学习”。
          startupCourseCheckPending = true;
          startDirectCourseScrollTest();
        }
      }, 500);

      return;
    }

    if (!automationStarted) return;

    // 选中的视频尚未加载完成时，只等待/重试本节，不重新滚动课程列表。
    if (handleCourseVideoLoad()) return;

    // 4.6：点击“立即播放”后的首次任务不是播放当前 video，
    // 而是先确认课程状态。此阶段忽略页面旧 video 的播放/结束状态。
    if (startupCourseCheckPending) {
      awaitingExamAfterVideo = false;
      videoEndedAt = 0;
      examWaitStartedAt = 0;

      if (currentVideo && !currentVideo.paused && !currentVideo.ended) {
        currentVideo.pause();
      }

      if (!courseScrollTimer && !courseStateChecking) {
        startDirectCourseScrollTest();
      }
      return;
    }

    // 已选中课程播放中发生网络错误或数据不足，也先留在本节恢复。
    if (currentCourseRow && currentVideo && !currentVideo.ended &&
        !awaitingExamAfterVideo && !videoEndedAt &&
        (currentVideo.error || currentVideo.readyState < 2)) {
      beginCourseVideoLoad(currentCourseRow, getCourseState(currentCourseRow), true);
      return;
    }

    // 视频正在正常播放：不滚动、不切课、不找考试。
    if (videoIsPlaying()) {
      stopCourseScrollTest();
      updateCourseStatus(currentVideo);
      return;
    }

    // 接近结尾只防止扫描切课，不能设置完成/考试锁；98%仍有未播放内容。
    // 前台或后台的末尾暂停均恢复本节，结束事件才进入下方完成处理。
    if (courseVideoNearEnd(currentVideo) && canContinueCourseFlow(currentVideo, true)) {
      stopCourseScrollTest();
      updateCourseStatus(currentVideo);
      recoverCurrentCourseVideo(currentVideo, '课程末尾尚未结束');
      return;
    }

    // 5.0：视频结束后先确认本节状态；待考试则考试，已学习且稳定则推进。
    if (currentVideo?.ended || videoEndedAt || awaitingExamAfterVideo) {
      awaitingExamAfterVideo = true;

      if (!videoEndedAt && currentVideo?.ended) videoEndedAt = Date.now();
      if (!examWaitStartedAt) examWaitStartedAt = videoEndedAt;

      stopCourseScrollTest();
      clearPendingFlowTimers();

      const endContext = resolveEndedCourseContext();
      observeEndedCourseContext(endContext);
      if (checkNextExam(endContext)) return;

      if (advanceAfterCourseWithoutExam(endContext)) return;

      const waited = Math.floor((Date.now() - examWaitStartedAt) / 1000);

      if (waited < 30) {
        showCourseStatus(
          `视频播放完成\n正在确认本节状态… ${waited}s`,
          '#722ed1'
        );
      } else {
        showCourseStatus(
          endContext.row ?
            `视频播放完成\n本节状态：${endContext.state || '尚未识别'}，等待更新或考试入口` :
            '视频播放完成\n当前课程暂未定位，已记录诊断',
          '#e85d04'
        );
      }

      return;
    }

    // 滑块刚出现/消失后的恢复窗口内，不把临时 pause 误判成“需要切课”。
    if (sliderRecoveryPending()) {
      stopCourseScrollTest();
      return;
    }

    // 没有正常播放的视频时，才允许扫描右侧课程列表。
    // 后台暂停仍属于本节课，先恢复，不能误触发切课扫描。
    if (canRecoverBackgroundVideo(currentVideo)) {
      scheduleBackgroundVideoRecovery(currentVideo);
      return;
    }

    // 当前课程发生非人工前台暂停时，恢复本节，不进入课程列表扫描。
    if (currentVideo?.paused && canContinueCourseFlow(currentVideo) &&
        currentVideo.readyState >= 2 && !currentVideo.error) {
      stopCourseScrollTest();
      recoverCurrentCourseVideo(currentVideo, '非人工前台暂停');
      return;
    }

    if (
      !courseScrollTimer &&
      !courseStateChecking
    ) {
      startDirectCourseScrollTest();
    }
  }

  // 3.4：弹窗/遮罩层出现或消失后，再检查一次视频是否被暂停。
  // 4.2：完整合并“河南继续医学教育 - 滑块弹窗调试 1.2”。
  // 当前课程立即检查，保留一次 500ms 复查以覆盖稍晚到达的页面 pause。
  function ensureVideoPlayingAfterSlider(reason = '') {
    return recoverCurrentCourseVideo(currentVideo, reason || '课程滑块变化', true);
  }

  function scheduleSliderVideoCheck(reason) {
    clearTimeout(sliderResumeTimer);

    // 4.3：在这段时间内禁止课程扫描把滑块造成的临时暂停误判成切课条件。
    sliderRecoveryUntil = Date.now() + 1400;
    ensureVideoPlayingAfterSlider(reason);

    sliderResumeTimer = setTimeout(() => {
      sliderResumeTimer = null;

      if (!manualPaused) {
        ensureVideoPlayingAfterSlider(reason);
      }
    }, 500);
  }

  function checkSliderPopup() {
    observeDiagnosticPopupState();
    let sliderVisible = false;

    document
      .querySelectorAll('.el-dialog.myDialogClass')
      .forEach(dialog => {
        const text = dialog.textContent || '';
        const slider = dialog.querySelector('.vertifyWrap');

        if (text.includes('打卡') && slider) {
          sliderVisible = true;

          const overlay = dialog.closest('.el-overlay');

          if (overlay) {
            overlay.style.setProperty(
              'display',
              'none',
              'important'
            );
          } else {
            dialog.style.setProperty(
              'display',
              'none',
              'important'
            );
          }

          if (document.body) {
            document.body.style.removeProperty('overflow');
            document.body.style.removeProperty('padding-right');
          }
        }
      });

    // 第一次检测到滑块出现
    if (sliderVisible && !sliderWasVisible) {
      sliderWasVisible = true;
      recordPlaybackDiagnostic('课程滑块弹窗出现');
      scheduleSliderVideoCheck('滑块弹窗出现');
    }

    // 滑块从 DOM 中消失
    if (!sliderVisible && sliderWasVisible) {
      sliderWasVisible = false;
      recordPlaybackDiagnostic('课程滑块弹窗消失');
      scheduleSliderVideoCheck('滑块弹窗消失');
    }
    observeDiagnosticPopupState();
  }

  function setupCheckinSliderHider() {
    if (!document.documentElement) return;


    const observer = new MutationObserver(() => {
      // MutationObserver 自身合并本轮 DOM 更新，直接检查，避免后台 50ms 定时器拖延至一分钟。
      checkSliderPopup();
    });

    checkSliderPopup();

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });

    // 与 1.2 一致：页面第一次加载完成后也延迟检查一次。
    window.addEventListener('load', () => {
      scheduleSliderVideoCheck('页面加载完成');
    });
  }

  function isCheckinSliderPopupNode(node) {
    if (!(node instanceof Element)) return false;

    const dialogs = [];

    if (node.matches?.('.el-dialog.myDialogClass')) {
      dialogs.push(node);
    }

    dialogs.push(
      ...node.querySelectorAll?.('.el-dialog.myDialogClass') || []
    );

    // node 可能本身就是包含弹窗的 overlay。
    const closestDialog = node.closest?.('.el-dialog.myDialogClass');
    if (closestDialog) dialogs.push(closestDialog);

    return dialogs.some(dialog => {
      const text = dialog.textContent || '';
      return text.includes('打卡') && !!dialog.querySelector('.vertifyWrap');
    });
  }

  function isRelevantPopupNode(node) {
    if (!(node instanceof Element)) return false;

    // 4.3：打卡滑块只交给 500ms 专用恢复逻辑处理，
    // 避免旧的 150ms 通用弹窗恢复机制提前 play()。
    if (isCheckinSliderPopupNode(node)) return false;

    const selector = [
      '.el-dialog__wrapper',
      '.el-message-box__wrapper',
      '.el-message-box',
      '.v-modal',
      '.el-overlay',
      '[role="dialog"]',
      '[class*="captcha"]',
      '[class*="verify"]',
      '[class*="slider"]'
    ].join(',');

    if (node.matches(selector) || node.querySelector(selector)) return true;

    const text = textOf(node);
    return /滑块|拖动|验证|验证码|请确认是否交卷|温馨提示|请勿尝试快进视频|课程学习存在异常/.test(text);
  }

  function resumeVideoAfterPopupChange() {
    return recoverCurrentCourseVideo(currentVideo, '通用弹窗变化');
  }

  function setupPopupVideoRecovery() {
    if (!document.documentElement || popupRecoveryObserverInstalled) return;
    popupRecoveryObserverInstalled = true;

    let timer = null;

    const observer = new MutationObserver(mutations => {
      if (isExamPage()) {
        requestExamFlow('试卷DOM变化');
        return;
      }
      let popupChanged = false;

      for (const mutation of mutations) {
        if (mutation.type === 'attributes' || mutation.type === 'characterData') {
          popupChanged = isRelevantPopupNode(mutation.target?.nodeType === 3 ? mutation.target.parentElement : mutation.target);
        }
        for (const node of mutation.addedNodes || []) {
          if (isRelevantPopupNode(node)) {
            popupChanged = true;
            break;
          }
        }

        if (!popupChanged) {
          for (const node of mutation.removedNodes || []) {
            if (isRelevantPopupNode(node)) {
              popupChanged = true;
              break;
            }
          }
        }

        if (popupChanged) break;
      }

      if (!popupChanged) return;

      observeDiagnosticPopupState();
      resumeVideoAfterPopupChange();
      clearTimeout(timer);
      timer = setTimeout(resumeVideoAfterPopupChange, 150);
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'disabled', 'aria-disabled', 'aria-hidden', 'hidden', 'inert']
    });
  }

  function createExamStatusBox() {
    if (isExamPage()) wasExamPage = true;

    if (examStatusBox || !document.body || !isExamPage()) {
      return examStatusBox;
    }

    examStatusBox = document.createElement('button');
    examStatusBox.type = 'button';
    examStatusBox.addEventListener('click', toggleAutomationFromStatus);
    examStatusColor = '';

    Object.assign(examStatusBox.style, {
      position: 'fixed',
      right: '18px',
      bottom: '18px',
      zIndex: '2147483647',
      padding: '10px 14px',
      color: '#fff',
      background: '#1677ff',
      borderRadius: '8px',
      fontSize: '14px',
      lineHeight: '1.5',
      boxShadow: '0 4px 14px rgba(0,0,0,.25)'
    });

    mountHelperControl(examStatusBox, '.helper-status-slot', 'helper-status');
    updatePauseControl();
    return examStatusBox;
  }

  function showExamStatus(message, color = '#1677ff') {
    if (!automationStarted || !isExamPage()) return;

    const box = createExamStatusBox();
    if (!box) return;

    // 相同状态不重复写DOM，避免考试观察器被自己的状态框不断唤醒。
    if (examStatusColor !== color) { box.style.background = color; examStatusColor = color; }
    if (box.textContent !== message) box.textContent = message;
    updatePauseControl();
  }

  function requestExamFlow(reason) {
    if (!isExamPage() || manualPaused || backgroundPageHidden) return;
    startAutomationFromDirectExam();
    if (!automationStarted || examFlowQueued) return;
    examFlowQueued = true;
    const sessionId = examSessionId;
    // 合并本轮事件，等网页本轮渲染提交后检查；不等待后台定时器。
    Promise.resolve().then(() => {
      examFlowQueued = false;
      if (!automationStarted || manualPaused || backgroundPageHidden || !isExamPage()) return;
      syncExamSession();
      if (sessionId !== examSessionId) { requestExamFlow('新考试重新检查'); return; }
      try { runExamFlow(reason); }
      catch (error) {
        recordPlaybackDiagnostic('考试流程检查异常', null, { error: String(error) });
      }
    });
  }

  function recordExamFlowState(reason, state) {
    const info = pageInfo();
    const detail = {
      examState: state, questionCount: questions.length,
      examCurrent: info?.current ?? null, examTotal: info?.total ?? null,
      answeredCount: answeredPages.size, submitted, advancing
    };
    const key = JSON.stringify(detail);
    if (key === examFlowLastState) return;
    examFlowLastState = key;
    examFlowDiagnostic.lastState = { ...detail, time: new Date().toISOString() };
    recordPlaybackDiagnostic('考试流程状态', null, { ...detail, triggerReason: reason });
  }

  function runExamFlow(reason) {
    if (submitted) {
      if (confirmExamFeedbackReturn()) {
        recordExamFlowState(reason, '考试已提交，正在返回课程');
        return;
      }
      confirmSubmit();
      recordExamFlowState(reason, '等待交卷结果');
      return;
    }
    if (confirmStartExam()) { recordExamFlowState(reason, '等待开始弹窗关闭'); return; }
    if (!questions.length) { recordExamFlowState(reason, '等待题库响应'); return; }
    const question = findCurrentQuestion();
    if (!question) {
      showExamStatus('当前题未匹配到已购答案，已停止自动答题。可能未购买或题干不匹配；请勿重复购买，不会自动补查或交卷。', '#e85d04');
      recordExamFlowState(reason, '当前题无已购答案'); return;
    }
    const info = pageInfo();
    if (advancing && info && `${info.current}/${info.total}` !== lastPage) advancing = false;
    if (selectCurrentQuestion()) {
      recordExamFlowState(reason, '等待选项渲染');
      return;
    }
    autoTurnExam();
    recordExamFlowState(reason, submitted ? '等待交卷结果' : advancing ? '等待下一题渲染' :
      currentQuestionAnswered() ? '选项已选，检查翻页入口' : '等待选项就绪');
  }

  function loadAnswers(result) {
    if (!isExamPage()) return;

    // 题库响应可能早于页面轮询到达，需在这里同步启动直接考试流程。
    startAutomationFromDirectExam();

    const list = result?.ok === true ? result.questions : null;
    examFlowDiagnostic.answerResponses++;
    if (!Array.isArray(list)) {
      recordPlaybackDiagnostic('考试题库响应格式未识别', null);
      requestExamFlow('题库响应格式未识别');
      return;
    }

    questions = [];
    for (const question of list) {
      if (!question || typeof question.title !== 'string') continue;
      const titleKey = normalize(question.title);
      if (!titleKey) continue;
      questions.push({
        title: question.title, titleKey, type: String(question.type),
        answers: question.answer_labels.slice(),
        answerValues: question.answer_values.slice()
      });
    }
    examFlowDiagnostic.loadedQuestions = questions.length;
    recordPlaybackDiagnostic('考试题库已读取', null, { questionCount: questions.length });

    showExamStatus(`题库已读取：${questions.length} 题`);
    requestExamFlow('题库响应');
  }

  function findCurrentQuestion() {
    if (!document.body || !isExamPage()) return null;

    const pageText = normalize(document.body.innerText);

    const matches = questions.filter(question => question.titleKey && pageText.includes(question.titleKey));
    if (matches.length === 1) return matches[0];
    // 题干包含另一道短题干时，优先完整的长题干；同长度歧义则等待。
    let longest = null;
    let tied = false;
    for (const question of matches) {
      if (!longest || question.titleKey.length > longest.titleKey.length) { longest = question; tied = false; }
      else if (question.titleKey.length === longest.titleKey.length) tied = true;
    }
    return longest && !tied && matches.every(question => longest.titleKey.includes(question.titleKey)) ? longest : null;
  }

  function questionAnswerPlan(question) {
    if (question.answerValues) {
      // Resolve against actual option content; never trust an upstream letter after shuffling.
      const inputType = question.type === '1' ? 'checkbox' : 'radio';
      const inputs = [...document.querySelectorAll(`input[type="${inputType}"]`)];
      const optionTexts = inputs.map(input => {
        const label = input.closest('label') || input.labels?.[0];
        const content = label?.querySelector('.el-radio__label, .el-checkbox__label') || label;
        const text = (content?.innerText || content?.textContent || '').normalize('NFKC').trim();
        return [normalize(text), normalize(text.replace(/^[A-Z][.．、:：)）]\s*/i, ''))];
      });
      const indices = question.answerValues.map(value => {
        const key = normalize(value);
        const matches = optionTexts.map((texts, index) => texts.includes(key) ? index : -1).filter(index => index >= 0);
        return key && matches.length === 1 ? matches[0] : -1;
      });
      const valid = indices.length > 0 && indices.every(index => index >= 0) && new Set(indices).size === indices.length &&
        (question.type === '1' || indices.length === 1);
      return { valid, indices, wanted: new Set(indices) };
    }
    return { valid: false, indices: [], wanted: new Set() };
  }

  function selectCurrentQuestion() {
    if (!automationStarted || manualPaused || !isExamPage()) return;
    if (confirmStartExam()) return;
    if (
      !questions.length ||
      submitted
    ) return;

    const question = findCurrentQuestion();
    if (!question) return;
    const plan = questionAnswerPlan(question);
    if (!plan.valid) {
      showExamStatus('已购答案与页面选项无法唯一匹配，已暂停；不会按字母猜选或重新收费。', '#e85d04');
      return;
    }

    const inputType = question.type === '1' ? 'checkbox' : 'radio';
    const inputs = [...document.querySelectorAll(`input[type="${inputType}"]`)];
    if (!inputs.length) return;

    let selected = 0;

    // 不完整的选项渲染时不先点部分答案；无响应点击也不会造成无限微任务循环。
    if (plan.indices.some(index => !inputs[index])) return;
    const wanted = plan.wanted;
    const questionKey = `${examSessionId}:${pageInfo()?.current ?? ''}:${question.titleKey || question.title || ''}`;
    for (let index = 0; index < inputs.length; index++) {
      const input = inputs[index];
      const shouldCheck = wanted.has(index);
      if (question.type !== '1' && !shouldCheck) continue;
      const attempt = examInputAttempts.get(input);
      if (input.disabled || Boolean(input.checked) === shouldCheck ||
          (attempt && attempt.questionKey === questionKey && attempt.checked === shouldCheck && Date.now() - attempt.at < 1000)) continue;
      examInputAttempts.set(input, { checked: shouldCheck, at: Date.now(), questionKey });
      try { input.click(); selected++; }
      catch (error) { examInputAttempts.delete(input); throw error; }
      // 每轮只改一个选项，下一次微任务复查组件提交后的状态，避免批量点击覆盖多选数组。
      break;
    }

    if (selected) {
      clearExamSubmitDelay();
      examFlowDiagnostic.selectedOptions += selected;
      recordPlaybackDiagnostic('考试选项已点击', null, { selectedCount: selected, examCurrent: pageInfo()?.current ?? null });
      requestExamFlow('选项点选后的复查');
      showExamStatus(
        `当前答案：${question.answers.join('、')}\n已点选：${selected} 项`
      );
    }
    return selected;
  }

  function findButton(name) {
    return [...document.querySelectorAll('button')]
      .find(button => textOf(button) === name && !button.disabled);
  }

  function pageInfo() {
    if (!document.body || !isExamPage()) return null;

    const match = document.body.innerText.match(/(\d+)\s*\/\s*(\d+)/);
    if (!match || Number(match[1]) < 1 || Number(match[2]) < Number(match[1])) return null;

    return {
      current: Number(match[1]),
      total: Number(match[2])
    };
  }

  function currentQuestionAnswered() {
    const question = findCurrentQuestion();
    if (question?.answers?.length) {
      const inputType = question.type === '1' ? 'checkbox' : 'radio';
      const inputs = [...document.querySelectorAll(`input[type="${inputType}"]`)];
      // 事件触发可能在多选组件更新途中到达，全部目标选项就绪后才翻页。
      const plan = questionAnswerPlan(question);
      return plan.valid && plan.indices.every(index => !!inputs[index]?.checked) &&
        inputs.every((input, index) => !input.checked || plan.wanted.has(index));
    }
    return false;
  }

  function inspectExamStartDialog(dialog) {
    const chain = [];
    let hiddenReason = !dialog.isConnected ? 'disconnected' :
      !dialog.getClientRects().length ? 'no-layout' : '';
    let leaving = false;
    let transparent = false;
    for (let node = dialog, depth = 0; node && depth < 16; node = node.parentElement, depth++) {
      const style = typeof getComputedStyle === 'function' ? getComputedStyle(node) : {};
      const className = String(node.getAttribute?.('class') || node.className || '');
      const hidden = !!node.hidden;
      const ariaHidden = node.getAttribute?.('aria-hidden') === 'true';
      const leaveClass = className.split(/\s+/).find(name => /-leave-(?:from|active|to)$/.test(name)) || '';
      if (leaveClass) leaving = true;
      if (style.opacity === '0') transparent = true;
      if (!hiddenReason) {
        if (hidden) hiddenReason = 'hidden-attribute';
        else if (ariaHidden) hiddenReason = 'aria-hidden';
        else if (style.display === 'none') hiddenReason = 'display-none';
        else if (style.visibility === 'hidden' || style.visibility === 'collapse') hiddenReason = 'visibility-hidden';
      }
      chain.push({ depth, className: className.slice(0, 160), display: style.display,
        visibility: style.visibility, opacity: style.opacity, pointerEvents: style.pointerEvents,
        hidden, ariaHidden, leaveClass });
      if (node === document.body) break;
    }
    return { hiddenReason, leaving, transparent, chain };
  }

  function examQuestionControlsReady() {
    const question = findCurrentQuestion();
    if (!question || !pageInfo()) return false;
    const plan = questionAnswerPlan(question);
    if (!plan.valid) return false;
    const type = question.type === '1' ? 'checkbox' : 'radio';
    const inputs = [...document.querySelectorAll(`input[type="${type}"]`)];
    return plan.indices.every(index => {
      const input = inputs[index];
      if (!input?.isConnected || input.disabled || !input.getClientRects().length || input.closest?.('[inert]')) return false;
      if (typeof getComputedStyle !== 'function') return true;
      const style = getComputedStyle(input);
      // 自定义单选框通常将原生input透明化，opacity=0不代表选项不可用。
      return style.display !== 'none' && style.visibility !== 'hidden' && style.visibility !== 'collapse';
    });
  }

  function recordExamStartDialogState(state, snapshot, controlsReady, decision, button) {
    const detail = { ...snapshot, confirmed: state.confirmedAt !== null,
      controlsReady, decision, confirmButtonEnabled: !!button };
    const signature = JSON.stringify(detail);
    const waitedMs = state.confirmedAt === null ? 0 : Date.now() - state.confirmedAt;
    const overdue = waitedMs >= 10000 && decision === '等待弹窗关闭' && !state.overdueLogged;
    if (signature === state.signature && !overdue) return;
    state.signature = signature;
    if (overdue) state.overdueLogged = true;
    // 只记录状态和CSS信息，不记录试卷题干、答案、账号或请求凭据。
    recordPlaybackDiagnostic(overdue ? '开始弹窗关闭等待超时' : '开始考试弹窗状态', null,
      { ...detail, confirmedElapsedMs: waitedMs });
  }

  function confirmStartExam() {
    if (!automationStarted || manualPaused || !isExamPage()) return false;
    syncExamSession();
    const dialogs = document.querySelectorAll('.el-message-box, .el-dialog, [role="dialog"]');
    for (const dialog of dialogs) {
      if (!/本场考试时间为\d+(?:\.\d+)?分钟[，,]?请(?:确定|确认)是否开始考试/.test(textOf(dialog))) continue;
      let state = examStartDialogStates.get(dialog);
      if (!state || state.sessionId !== examSessionId) {
        state = { sessionId: examSessionId, confirmedAt: null, signature: '', overdueLogged: false };
        examStartDialogStates.set(dialog, state);
      }
      const snapshot = inspectExamStartDialog(dialog);
      if (snapshot.hiddenReason) {
        recordExamStartDialogState(state, snapshot, false, '弹窗已隐藏', null);
        continue;
      }
      const button = [...dialog.querySelectorAll('button, .el-button, [role="button"]')]
        .find(node => /^(确认|确定)$/.test(textOf(node)) && isEnabled(node));
      if (button && examStartConfirmedButtons.has(button) && state.confirmedAt === null) state.confirmedAt = Date.now();
      const controlsReady = state.confirmedAt !== null && snapshot.leaving && examQuestionControlsReady();
      // 已点击确认 + 框架已进入离场状态 + 题目控件就绪，三者同时成立才放行。
      // 不删除节点、不重复确认、不强行触发动画结束；冻结本身仍由浏览器管理。
      if (state.confirmedAt !== null && snapshot.leaving && controlsReady) {
        recordExamStartDialogState(state, snapshot, true, '已确认离场且试卷就绪，继续流程', button);
        continue;
      }
      if (button && !examStartConfirmedButtons.has(button) && !snapshot.leaving) {
        examStartConfirmedButtons.add(button);
        state.confirmedAt = Date.now();
        try { button.click(); }
        catch (error) { examStartConfirmedButtons.delete(button); state.confirmedAt = null; throw error; }
        recordPlaybackDiagnostic('已确认开始考试', null);
        showExamStatus('已确认开始考试\n等待试卷就绪…', '#1677ff');
        requestExamFlow('开始考试确认后的复查');
      }
      recordExamStartDialogState(state, snapshot, controlsReady,
        state.confirmedAt === null ? '等待确认按钮可用' : '等待弹窗关闭', button);
      return true;
    }
    return false;
  }

  function confirmExamFeedbackReturn() {
    if (!automationStarted || manualPaused || !isExamPage() || !submitted || !examSubmitSucceeded) return false;
    const feedbackPages = [...document.querySelectorAll('.feedBackPage')]
      .filter(page => page.isConnected && page.getClientRects().length > 0);
    for (const page of feedbackPages) {
      const button = [...page.querySelectorAll('button, .el-button, [role="button"]')]
        .find(node => textOf(node) === '返回' && isEnabled(node));
      if (!button) continue;
      if (examFeedbackReturnButtons.has(button)) return true;
      examFeedbackReturnButtons.add(button);
      recordPlaybackDiagnostic('考试提交成功，返回原课程', null);
      showExamStatus('考试已提交\n正在返回课程…', '#1677ff');
      try { button.click(); }
      catch (error) { examFeedbackReturnButtons.delete(button); throw error; }
      return true;
    }
    return false;
  }

  function confirmSubmit() {
    if (!automationStarted || manualPaused || !isExamPage()) return false;
    // 3.4：只处理“请确认是否交卷”对应的弹窗，避免误点其他确认按钮。
    const dialogs = [
      ...document.querySelectorAll(
        '.el-message-box__wrapper, .el-message-box, .el-dialog__wrapper, [role="dialog"]'
      )
    ];

    // HENAN ANSWER REVIEW START
    const answerReviewDialog = dialogs.find(dialog => {
      const dialogText = textOf(dialog);
      return dialog.isConnected && dialog.getClientRects().length > 0 &&
        dialogText.includes('请您认真检查并核对') &&
        dialogText.includes('参考答案') &&
        dialogText.includes('继续交卷');
    });
    if (answerReviewDialog) {
      const continueButton = [...answerReviewDialog.querySelectorAll(
        'button, .el-button, [role="button"]'
      )].find(button => textOf(button) === '继续交卷' &&
        !button.disabled && button.getAttribute('aria-disabled') !== 'true' &&
        !button.classList.contains('is-disabled') && !button.classList.contains('disabled'));
      if (!continueButton || examAnswerReviewConfirmedButtons.has(continueButton)) return true;
      examAnswerReviewConfirmedButtons.add(continueButton);
      try { continueButton.click(); }
      catch (error) { examAnswerReviewConfirmedButtons.delete(continueButton); throw error; }
      examFlowDiagnostic.submitConfirms++;
      recordPlaybackDiagnostic('已确认答案核对并继续交卷', null);
      showExamStatus('检测到答案核对提示\n已自动继续交卷', '#722ed1');
      requestExamFlow('继续交卷确认后的复查');
      return true;
    }
    // HENAN ANSWER REVIEW END

    const submitDialog = dialogs.find(dialog => {
      const text = textOf(dialog);
      return (
        dialog.isConnected && dialog.getClientRects().length > 0 && (text.includes('请确认是否交卷') ||
        (text.includes('温馨提示') && /(?:是否|确认|确定)(?:要|继续)?交卷/.test(text))
      ));
    });

    if (!submitDialog) return false;

    const confirmButton = [
      ...submitDialog.querySelectorAll(
        'button, .el-button, [role="button"]'
      )
    ].find(button => {
      const text = textOf(button);
      return (
        (text === '确认' || text === '确定' || text === '确认交卷') &&
        !button.disabled &&
        button.getAttribute('aria-disabled') !== 'true' &&
        !button.classList.contains('is-disabled') &&
        !button.classList.contains('disabled')
      );
    });

    if (!confirmButton) return false;
    if (examSubmitConfirmedButtons.has(confirmButton)) return true;

    examSubmitConfirmedButtons.add(confirmButton);
    try { confirmButton.click(); }
    catch (error) { examSubmitConfirmedButtons.delete(confirmButton); throw error; }
    examFlowDiagnostic.submitConfirms++;
    recordPlaybackDiagnostic('已确认交卷', null);
    showExamStatus('检测到交卷确认弹窗\n已自动确认交卷', '#722ed1');
    return true;
  }

  function submitExam() {
    const paidPage = pageInfo();
    if (!paidPage || questions.length < paidPage.total || !currentQuestionAnswered()) {
      clearExamSubmitDelay();
      return;
    }
    const submitButton = findButton('交卷');
    if (!submitButton || submitted) return;
    const sessionId = examSessionId;

    if (!examSubmitReadyAt) {
      examSubmitReadyAt = Date.now() + 3000;
      examSubmitDelayTimer = setTimeout(() => {
        examSubmitDelayTimer = null;
        if (sessionId === examSessionId && !submitted && !manualPaused && isExamPage()) {
          requestExamFlow('答案全部填入后的 3 秒等待结束');
        }
      }, 3000);
      recordPlaybackDiagnostic('答案全部填入，等待自动交卷', null, { delayMs: 3000 });
      showExamStatus('全部答案已填入\n3 秒后自动交卷…', '#722ed1');
      return;
    }
    if (Date.now() < examSubmitReadyAt) return;
    clearExamSubmitDelay();

    examSubmitSucceeded = false;
    examFeedbackReturnButtons = new WeakSet();
    submitted = true;
    examFlowDiagnostic.submitClicks++;
    recordPlaybackDiagnostic('已点击交卷', null, { answeredCount: answeredPages.size });
    showExamStatus('全部题目已完成\n正在交卷…', '#722ed1');
    try { submitButton.click(); }
    catch (error) { submitted = false; throw error; }
    syncExamSession();
    if (sessionId !== examSessionId || !submitted || manualPaused) return;
    requestExamFlow('交卷按钮点击');

    clearExamConfirmTimer();
    const deadline = Date.now() + 10000;
    const confirmTimer = setInterval(() => {
      if (examConfirmTimer !== confirmTimer) return;
      syncExamSession();
      if (sessionId !== examSessionId || manualPaused || !isExamPage() || Date.now() >= deadline) {
        clearExamConfirmTimer();
        return;
      }
      try { if (confirmSubmit()) clearExamConfirmTimer(); }
      catch (error) {
        clearExamConfirmTimer();
        recordPlaybackDiagnostic('交卷确认检查异常', null, { error: String(error) });
        // DOM观察器和常规定时复查仍可重试，不留下高频异常循环。
      }
    }, 50);
    examConfirmTimer = confirmTimer;
  }

  function autoTurnExam() {
    if (
      !automationStarted ||
      manualPaused ||
      !isExamPage() ||
      submitted
    ) return;

    if (confirmStartExam()) return;

    const info = pageInfo();
    if (!info) return;

    const pageKey = `${info.current}/${info.total}`;
    if (advancing && lastPage === pageKey && Date.now() - lastAdvanceAt >= 3000) {
      advancing = false;
      lastPage = '';
    }
    // 新题目已出现就解锁，不依赖后台可能被延迟的400ms回调。
    if (advancing && lastPage !== pageKey) advancing = false;

    if (!currentQuestionAnswered()) {
      clearExamSubmitDelay();
      showExamStatus(`第 ${info.current} 题等待选项…`, '#e85d04');
      return;
    }

    answeredPages.add(info.current);

    if (info.current < info.total) {
      clearExamSubmitDelay();
      const nextButton = findButton('下一题');

      if (nextButton && !advancing && lastPage !== pageKey) {
        advancing = true;
        lastPage = pageKey;
        lastAdvanceAt = Date.now();
        showExamStatus(`第 ${info.current} 题已选\n进入下一题…`);
        examFlowDiagnostic.nextClicks++;
        recordPlaybackDiagnostic('考试下一题已点击', null, { examCurrent: info.current, examTotal: info.total });
        try { nextButton.click(); }
        catch (error) { advancing = false; lastPage = ''; throw error; }
        requestExamFlow('翻页按钮点击');

      }

      return;
    }

    if (
      AUTO_SUBMIT &&
      info.current === info.total &&
      answeredPages.size >= info.total
    ) {
      submitExam();
    } else {
      clearExamSubmitDelay();
      showExamStatus(
        `已到最后一题\n已记录 ${answeredPages.size}/${info.total} 题`,
        '#e85d04'
      );
    }
  }

  function parseHenanRequestBody(body) {
    if (!body) return null;
    try {
      if (typeof body === 'string') {
        try { return JSON.parse(body); }
        catch { return Object.fromEntries(new URLSearchParams(body)); }
      }
      if (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams) return Object.fromEntries(body);
      if (typeof FormData !== 'undefined' && body instanceof FormData) return Object.fromEntries(body);
      if (Object.getPrototypeOf(body) === Object.prototype) return body;
    } catch {}
    return null;
  }

  function captureHenanMemberId(body) {
    const data = parseHenanRequestBody(body);
    if (data && data.memberId !== undefined && data.memberId !== null && String(data.memberId).trim()) {
      henanMemberId = data.memberId;
    }
    return data;
  }

  function parseHenanUrl(url) {
    try { return new URL(String(url || ''), location.href); }
    catch { return null; }
  }

  function isHenanApiRequest(url) {
    const parsed = parseHenanUrl(url);
    return !!parsed && parsed.origin === location.origin && parsed.pathname.startsWith('/xxpt/api/');
  }

  function isHenanCourseInfoRequest(url, method) {
    const parsed = parseHenanUrl(url);
    return String(method || 'GET').toUpperCase() === 'POST' && !!parsed &&
      parsed.origin === location.origin && parsed.pathname === HENAN_COURSE_INFO_PATH;
  }

  function isHenanExamSubmitRequest(url, method) {
    const parsed = parseHenanUrl(url);
    return String(method || 'GET').toUpperCase() === 'POST' && !!parsed &&
      parsed.origin === location.origin && parsed.pathname === HENAN_EXAM_SUBMIT_PATH;
  }

  function acceptHenanExamSubmitResponse(value, request, transport) {
    syncExamSession();
    if (!submitted || !isExamPage() || !request?.route ||
        request.route !== activeExamRoute || request.sessionId !== examSessionId) return false;
    const code = Number(value?.code);
    if (!Number.isFinite(code)) return false;
    if (!examSubmitSucceeded) {
      examSubmitSucceeded = true;
      recordPlaybackDiagnostic('考试交卷响应已确认', null, { transport, businessCode: code });
    }
    requestExamFlow('考试交卷终态响应');
    return true;
  }

  function inspectHenanExamSubmitFetchResponse(response, url, method, request) {
    if (!request || !response?.ok || !isHenanExamSubmitRequest(url, method)) return;
    try {
      response.clone().json().then(value => acceptHenanExamSubmitResponse(value, request, 'fetch')).catch(() => {});
    } catch {}
  }

  function inspectHenanExamSubmitXhrResponse(xhr, context) {
    if (!context?.examSubmitRequest || xhr.status < 200 || xhr.status >= 300 ||
        !isHenanExamSubmitRequest(context.url, context.method)) return;
    try {
      const value = xhr.responseType === 'json' ? xhr.response :
        !xhr.responseType || xhr.responseType === 'text' ? JSON.parse(xhr.responseText) : null;
      acceptHenanExamSubmitResponse(value, context.examSubmitRequest, 'XHR');
    } catch {}
  }

  // 只使用本页首次请求。平台先高亮再异步挂载视频，重选同一行不会再次加载。
  let initialLesson;
  function trackInitialLesson(url, method, body) {
    if (initialLesson === null || !initialStudyHash || !isHenanCourseInfoRequest(url, method)) return;
    const data = parseHenanRequestBody(body);
    const project = readCoursePageKey();
    const rowId = String(data?.coursesId ?? '');
    const base = '#/remoteProject/studyInterface/' + project;
    const hash = initialStudyHash.replace(/\/$/, '');
    if (initialLesson || !project || !rowId || String(data?.projectId) !== project ||
        (hash !== base && hash !== base + '/' + encodeURIComponent(rowId)) ||
        document.querySelector('.videoLeft video')) {
      initialLesson = null;
      return;
    }
    initialLesson = { rowId, project };
  }

  function patchHenanCourseInfoObject(url, method, value, ok) {
    if (!isHenanCourseInfoRequest(url, method) || !value?.data || typeof value.data !== 'object') return false;
    if (initialLesson && ok && (value.code === 0 || value.code === '0') &&
        String(value.data.coursesId) === initialLesson.rowId &&
        String(value.data.projectId ?? initialLesson.project) === initialLesson.project &&
        !document.querySelector('.videoLeft video')) {
      initialLesson.url = value.data.videoUrl && parseHenanUrl(value.data.videoUrl)?.href;
    }
    value.data.clock = [];
    value.data.flag = 1;
    return true;
  }

  async function patchHenanFetchCourseInfoResponse(response, url, method) {
    if (!isHenanCourseInfoRequest(url, method)) return response;
    try {
      const value = await response.clone().json();
      if (!patchHenanCourseInfoObject(url, method, value, response.ok)) return response;
      const replacement = new Response(JSON.stringify(value), {
        status: response.status, statusText: response.statusText, headers: response.headers
      });
      for (const name of ['url', 'redirected', 'type']) {
        try { Object.defineProperty(replacement, name, { configurable: true, value: response[name] }); } catch {}
      }
      return replacement;
    } catch { return response; }
  }

  function patchHenanXhrCourseInfo(xhr, context) {
    if (!context || context.courseInfoPatched || xhr.readyState !== 4 ||
        !isHenanCourseInfoRequest(context.url, context.method)) return;
    context.courseInfoPatched = true;
    try {
      const responseType = xhr.responseType || '';
      const value = responseType === 'json' ? xhr.response :
        responseType === '' || responseType === 'text' ? JSON.parse(xhr.responseText) : null;
      if (!patchHenanCourseInfoObject(context.url, context.method, value, xhr.status >= 200 && xhr.status < 300)) return;
      const serialized = JSON.stringify(value);
      if (responseType === 'json') {
        Object.defineProperty(xhr, 'response', { configurable: true, get: () => value });
      } else {
        Object.defineProperty(xhr, 'responseText', { configurable: true, get: () => serialized });
        Object.defineProperty(xhr, 'response', { configurable: true, get: () => serialized });
      }
    } catch (error) {
      recordPlaybackDiagnostic('课程信息兼容处理失败', currentVideo, { error: String(error) });
    }
  }

  function normalizeHenanCourseId(value) {
    const text = String(value ?? '').trim();
    if (!text) return null;
    const number = Number(text);
    return Number.isFinite(number) && String(number) === text ? number : text;
  }

  function activeHenanCourseId(video = currentVideo) {
    const binding = video && courseFlowBindings.get(video);
    if (binding?.lessonId && binding.source === diagnosticSource(video)) return normalizeHenanCourseId(binding.lessonId);
    const boundRow = binding?.source === diagnosticSource(video) && binding.row?.isConnected ? binding.row : null;
    const boundId = boundRow?.id || boundRow?.closest?.('li[id]')?.id;
    if (boundId) return normalizeHenanCourseId(boundId);
    if (currentCourseRow?.isConnected && currentCourseRow.id) return normalizeHenanCourseId(currentCourseRow.id);
    const currentRowId = currentCourseRow?.closest?.('li[id]')?.id;
    if (currentRowId) return normalizeHenanCourseId(currentRowId);
    const selected = document.querySelector('.indexLeft.animat')?.closest('li[id]');
    if (selected?.id) return normalizeHenanCourseId(selected.id);
    const routeId = /^#\/remoteProject\/studyInterface\/[^/?#]+\/([^/?#]+)/.exec(location.hash || '')?.[1];
    try { return routeId ? normalizeHenanCourseId(decodeURIComponent(routeId)) : null; }
    catch { return null; }
  }

  function postHenanApi(path, data) {
    return new Promise(resolve => {
      try {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', location.origin + path, true);
        xhr.timeout = 8000;
        xhr.setRequestHeader('Content-Type', 'application/json;charset=utf-8');
        const token = document.cookie.match(/(?:^|;\s*)xxpt-Token=([^;]+)/);
        if (token) xhr.setRequestHeader('Authorization', 'Bearer ' + decodeURIComponent(token[1]));
        xhr.onload = () => {
          try { resolve(JSON.parse(xhr.responseText)); }
          catch { resolve(null); }
        };
        xhr.onerror = xhr.onabort = xhr.ontimeout = () => resolve(null);
        xhr.send(JSON.stringify(data));
      } catch { resolve(null); }
    });
  }

  function maybeTopUpHenanDuration(video) {
    if (video !== currentVideo || courseVideoLoad || startupCourseCheckPending || !automationStarted || manualPaused || backgroundPageHidden ||
        anomalyDiagnostic.guardActive || courseChangePending || enteringExam || isExamPage() ||
        video.paused || video.ended || video.playbackRate !== 1 ||
        !Number.isFinite(video.duration) || video.duration <= 5 ||
        !Number.isFinite(video.currentTime) || video.currentTime < 0 ||
        video.duration - video.currentTime < 0 || video.duration - video.currentTime > 5) return;
    const coursesId = activeHenanCourseId();
    if (henanMemberId === null || !coursesId) return;
    const duration = Math.ceil(video.duration);
    const key = String(coursesId) + '@' + duration;
    if (henanLastTopUpKey === key) return;
    henanLastTopUpKey = key;
    recordPlaybackDiagnostic('结束前补报完整时长', video, { reportedTime: duration });
    postHenanApi(HENAN_SAVE_TIME_PATH, { memberId: henanMemberId, coursesId, time: duration }).catch(() => {});
  }

  function observeHenanHlsUrl(url) {
    if (!HENAN_HLS_RE.test(String(url || ''))) return false;
    syncHenanStreamCourse();
    const match = /(?:[?&])auth_key=(\d+)-/.exec(String(url || ''));
    if (match) henanStreamState.expiry = Number(match[1]) * 1000;
    return true;
  }

  function observeHenanHlsResponse(url, status) {
    if (!observeHenanHlsUrl(url)) return;
    const now = Date.now();
    if (status === 403) {
      henanStreamState.recent403 = henanStreamState.recent403.filter(at => now - at <= 40000);
      henanStreamState.recent403.push(now);
      henanStreamState.hits403 = henanStreamState.recent403.length;
      henanStreamState.last403At = now;
    }
  }

  function syncHenanStreamCourse() {
    const courseId = String(activeHenanCourseId() ?? '');
    if (!courseId || henanStreamState.courseId === courseId) return !!courseId;
    henanStreamState.courseId = courseId;
    henanStreamState.expiry = 0;
    henanStreamState.hits403 = 0;
    henanStreamState.recent403 = [];
    henanStreamState.last403At = 0;
    return true;
  }

  function canRecoverHenanStream() {
    syncHenanStreamCourse();
    return automationStarted && !manualPaused && !backgroundPageHidden && !anomalyDiagnostic.guardActive &&
      !courseChangePending && !enteringExam && !isExamPage() && !!currentVideo?.isConnected &&
      !currentVideo.ended && !awaitingExamAfterVideo && !videoEndedAt && !courseCompletionNotified &&
      !courseVideoLoad && !courseStateChecking && !courseScrollTimer && !startupCourseCheckPending &&
      henanMemberId !== null && !!activeHenanCourseId();
  }

  function pinHenanCourseInHash() {
    try {
      const projectId = readCoursePageKey();
      const coursesId = activeHenanCourseId();
      if (!projectId || !coursesId) return false;
      const target = '#/remoteProject/studyInterface/' + projectId + '/' + encodeURIComponent(coursesId);
      if (location.hash !== target) history.replaceState(history.state, '', target);
      return true;
    } catch { return false; }
  }

  function saveHenanPositionBeforeRefresh() {
    const video = currentVideo;
    const coursesId = activeHenanCourseId();
    if (!video?.isConnected || henanMemberId === null || !coursesId ||
        !Number.isFinite(video.currentTime) || video.currentTime < 1) return Promise.resolve(false);
    const time = Math.floor(video.currentTime);
    recordPlaybackDiagnostic('刷新前上报播放位置', video, { reportedTime: time });
    return postHenanApi(HENAN_SAVE_TIME_PATH, { memberId: henanMemberId, coursesId, time })
      .then(result => !!result && (result.code === 0 || result.code === 1 || result.code === -1));
  }

  function readHenanAutomationResume() {
    try {
      return JSON.parse(sessionStorage.getItem(HENAN_AUTOMATION_RESUME_KEY) || 'null');
    } catch {
      clearHenanAutomationResume();
      return null;
    }
  }

  function rememberHenanAutomationResume(now = Date.now()) {
    const projectId = readCoursePageKey() || activeCoursePageKey;
    const previous = readHenanAutomationResume();
    const markerProjectId = projectId || (isExamPage() ? previous?.projectId : '');
    if (!markerProjectId) return false;
    try {
      sessionStorage.setItem(HENAN_AUTOMATION_RESUME_KEY, JSON.stringify({
        at: now,
        projectId: String(markerProjectId)
      }));
      return true;
    } catch {
      return false;
    }
  }

  function clearHenanAutomationResume() {
    try { sessionStorage.removeItem(HENAN_AUTOMATION_RESUME_KEY); } catch {}
  }

  function resumeHenanAutomationAfterReload() {
    const marker = readHenanAutomationResume();
    if (!marker) return false;
    const age = Date.now() - marker.at;
    if (!Number.isFinite(marker.at) || age < 0 || age > 24 * 60 * 60 * 1000) {
      clearHenanAutomationResume();
      return false;
    }
    const projectId = readCoursePageKey();
    if (!projectId) return false;
    if (String(projectId) !== String(marker.projectId)) {
      clearHenanAutomationResume();
      return false;
    }
    recordPlaybackDiagnostic('刷新后恢复自动流程', currentVideo, { projectId });
    startCourseAutomation(currentVideo?.isConnected ? currentVideo : null);
    return automationStarted && !manualPaused;
  }

  function readHenanRecoveryBudget(now) {
    let state = {};
    try { state = JSON.parse(sessionStorage.getItem(HENAN_STREAM_RECOVERY_KEY) || '{}') || {}; } catch {}
    if (!Number.isFinite(state.windowAt) || now - state.windowAt > 30 * 60 * 1000) {
      state = { count: 0, lastAt: Number.isFinite(state.lastAt) ? state.lastAt : 0, windowAt: now };
    }
    return state;
  }

  function rememberHenanStreamResume(now = Date.now()) {
    const projectId = readCoursePageKey();
    const courseId = activeHenanCourseId();
    if (!projectId || !courseId) return false;
    try {
      sessionStorage.setItem(HENAN_STREAM_RESUME_KEY, JSON.stringify({
        at: now, projectId: String(projectId), courseId: String(courseId)
      }));
      return true;
    } catch { return false; }
  }

  function clearHenanStreamResume() {
    try { sessionStorage.removeItem(HENAN_STREAM_RESUME_KEY); } catch {}
  }

  function resumeHenanStreamAfterReload() {
    let marker;
    try { marker = JSON.parse(sessionStorage.getItem(HENAN_STREAM_RESUME_KEY) || 'null'); }
    catch { clearHenanStreamResume(); return false; }
    const age = Date.now() - marker?.at;
    if (!marker || !Number.isFinite(marker.at) || age < 0 || age > 2 * 60 * 1000) {
      if (marker) clearHenanStreamResume();
      return false;
    }
    const projectId = readCoursePageKey();
    if (!projectId) return false;
    if (String(projectId) !== String(marker.projectId)) {
      clearHenanStreamResume();
      return false;
    }
    const video = currentVideo?.isConnected ? currentVideo :
      ([...document.querySelectorAll('video')].find(candidate => candidate.isConnected && !candidate.ended) || null);
    if (!video) return false;
    const courseId = activeHenanCourseId(video);
    if (!courseId) return false;
    if (String(courseId) !== String(marker.courseId)) {
      clearHenanStreamResume();
      return false;
    }
    recordPlaybackDiagnostic('刷新后恢复当前课程', video, { projectId, courseId });
    startCourseAutomation(video);
    if (!automationStarted) return false;
    clearHenanStreamResume();
    return true;
  }

  function recoverHenanStream(reason) {
    if (!canRecoverHenanStream() || henanStreamState.pending) return false;
    const now = Date.now();
    if (now - henanStreamState.lastRecoverAt < 120000) return false;
    const budget = readHenanRecoveryBudget(now);
    if (now - (budget.lastAt || 0) < 120000 || (budget.count || 0) >= 8) return false;
    budget.count = (budget.count || 0) + 1;
    budget.lastAt = now;
    if (!rememberHenanStreamResume(now)) return false;
    try { sessionStorage.setItem(HENAN_STREAM_RECOVERY_KEY, JSON.stringify(budget)); }
    catch { clearHenanStreamResume(); return false; }
    henanStreamState.pending = true;
    henanStreamState.lastRecoverAt = now;
    const project = readCoursePageKey(), lesson = activeHenanCourseId(), video = currentVideo;
    const sameLesson = () => currentVideo === video && readCoursePageKey() === project && activeHenanCourseId() === lesson;
    recordPlaybackDiagnostic('播放流自动恢复', currentVideo, { reason, attempt: budget.count });
    showCourseStatus('播放资源需要刷新\n正在保存进度…', '#e85d04');
    Promise.race([
      saveHenanPositionBeforeRefresh(),
      new Promise(resolve => setTimeout(() => resolve(false), 2500))
    ]).finally(() => {
      if (!canRecoverHenanStream() || !sameLesson()) {
        clearHenanStreamResume();
        henanStreamState.pending = false;
        return;
      }
      if (!pinHenanCourseInHash()) {
        clearHenanStreamResume();
        henanStreamState.pending = false;
        return;
      }
      setTimeout(() => {
        let marker = null;
        try { marker = JSON.parse(sessionStorage.getItem(HENAN_STREAM_RESUME_KEY) || 'null'); } catch {}
        if (!canRecoverHenanStream() || !sameLesson() || !marker ||
            String(marker.projectId) !== String(readCoursePageKey()) ||
            String(marker.courseId) !== String(activeHenanCourseId())) {
          clearHenanStreamResume();
          henanStreamState.pending = false;
          return;
        }
        location.reload();
      }, 250);
    });
    return true;
  }

  function checkHenanStreamHealth() {
    if (!canRecoverHenanStream()) return false;
    const now = Date.now();
    if (henanStreamState.hits403 >= 3 && now - henanStreamState.last403At <= 40000) {
      return recoverHenanStream('40 秒内连续三次 HLS 403');
    }
    const errorOverlay = document.querySelector('.by-player__error-overlay');
    const errorVisible = !!errorOverlay && (typeof errorOverlay.checkVisibility === 'function' ?
      errorOverlay.checkVisibility({ visibilityProperty: true, opacityProperty: true }) :
      errorOverlay.offsetParent !== null);
    if (errorVisible) return recoverHenanStream('播放器错误浮层');
    return false;
  }

  function isTargetRequest(url, method) {
    if (String(method || 'GET').toUpperCase() !== 'POST') return false;
    try {
      const parsed = new URL(String(url || ''), 'https://yuancheng.henanyixue.com/');
      return parsed.origin === 'https://yuancheng.henanyixue.com' && parsed.pathname === API_PATH;
    } catch { return false; }
  }

  function parseProgressRequestEndpoint(url, method) {
    if (String(method || 'GET').toUpperCase() !== 'POST') return null;
    try {
      const parsed = new URL(String(url || ''), 'https://yuancheng.henanyixue.com/');
      return parsed.origin === 'https://yuancheng.henanyixue.com' &&
        parsed.pathname.startsWith('/xxpt/api/') && !parsed.pathname.includes('/exam/') ? parsed : null;
    } catch { return null; }
  }

  function describeProgressRequest(url, method, body) {
    const parsed = parseProgressRequestEndpoint(url, method);
    if (!parsed) return null;
    try {
      let data = null;
      if (typeof body === 'string') {
        try { data = JSON.parse(body); } catch { data = Object.fromEntries(new URLSearchParams(body)); }
      } else if (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams) {
        data = Object.fromEntries(body);
      } else if (typeof FormData !== 'undefined' && body instanceof FormData) {
        data = Object.fromEntries(body);
      }
      const time = data?.time;
      if (!data || !Object.prototype.hasOwnProperty.call(data, 'coursesId') ||
          !Object.prototype.hasOwnProperty.call(data, 'memberId') ||
          !((typeof time === 'number' || (typeof time === 'string' && time.trim() !== '')) && Number.isFinite(Number(time)))) return null;
      // 只保留路径、上报秒数和 ID 是否存在；不记录 token、ID、请求头或完整请求/响应内容。
      return { endpoint: parsed.pathname, reportedTime: Number(time), hasCourseId: !!data.coursesId, hasMemberId: !!data.memberId };
    } catch { return null; }
  }

  function startProgressRequest(detail, transport) {
    const report = { ...detail, requestId: ++progressRequestId, transport, startedAt: diagnosticNow() };
    progressReportDiagnostic.requests++;
    progressReportDiagnostic.lastRequestAt = new Date().toISOString();
    recordPlaybackDiagnostic('进度上报请求', currentVideo, report);
    return report;
  }

  function recordProgressResponse(report, status, businessCode, failure = '') {
    if (!report || report.completed) return;
    report.completed = true;
    progressReportDiagnostic.responses++;
    progressReportDiagnostic.lastResponseAt = new Date().toISOString();
    if (failure || !status) progressReportDiagnostic.networkFailures++;
    else if (status < 200 || status >= 300) progressReportDiagnostic.httpFailures++;
    const code = typeof businessCode === 'number' && Number.isFinite(businessCode) ? businessCode :
      typeof businessCode === 'string' && /^-?\d{1,6}$/.test(businessCode) ? businessCode : null;
    recordPlaybackDiagnostic('进度上报响应', currentVideo, {
      requestId: report.requestId, transport: report.transport, endpoint: report.endpoint,
      reportedTime: report.reportedTime, httpStatus: status, businessCode: code,
      elapsedMs: diagnosticNow() - report.startedAt, networkFailure: failure || null
    });
  }

  const nativeFetch = window.fetch;
  window.fetch = async function(input, init = {}) {
    const url = typeof input === 'string' ? input : input?.url || input?.href;
    const method = init?.method || input?.method || 'GET';
    trackInitialLesson(url, method, init?.body);
    observeHenanHlsUrl(url);
    if (isHenanApiRequest(url) && init?.body !== undefined) captureHenanMemberId(init.body);
    else if (isHenanApiRequest(url) && typeof input?.clone === 'function') {
      try { input.clone().text().then(captureHenanMemberId).catch(() => {}); } catch {}
    }
    const examRequest = isTargetRequest(url, method) ? captureExamRequest() : null;
    const examSubmitRequest = isHenanExamSubmitRequest(url, method) ? captureExamRequest() : null;
    let billingContextPromise = null;
    if (examRequest) {
      try {
        const body = init?.body !== undefined ? Promise.resolve(init.body) :
          typeof input?.clone === 'function' ? input.clone().text() : Promise.resolve(null);
        billingContextPromise = body.then(value => parseBillingContext(value)).catch(() => null);
      } catch { billingContextPromise = Promise.resolve(null); }
    }
    let report = null;
    let reportPromise = null;
    try {
      const detail = describeProgressRequest(url, method, init?.body);
      if (detail) report = startProgressRequest(detail, 'fetch');
    } catch {}
    // Request 对象的 body 只读取副本，不消费原 body，也不推迟网页发起请求。
    if (!report && init?.body === undefined && parseProgressRequestEndpoint(url, method) &&
        typeof input?.clone === 'function') {
      try {
        reportPromise = input.clone().text().then(body => {
          const detail = describeProgressRequest(url, method, body);
          return detail ? startProgressRequest(detail, 'fetch') : null;
        }).catch(() => null);
      } catch {}
    }
    let response;
    try { response = await nativeFetch.apply(this, arguments); }
    catch (error) {
      if (report) recordProgressResponse(report, 0, null, 'fetch-rejected');
      if (reportPromise) reportPromise.then(detail => {
        if (detail) recordProgressResponse(detail, 0, null, 'fetch-rejected');
      });
      throw error;
    }
    observeHenanHlsResponse(url, response.status);
    inspectHenanExamSubmitFetchResponse(response, url, method, examSubmitRequest);
    response = await patchHenanFetchCourseInfoResponse(response, url, method);
    const inspectResponse = activeReport => {
      if (!activeReport) return;
      try {
        response.clone().json().then(data => recordProgressResponse(activeReport, response.status, data?.code))
          .catch(() => recordProgressResponse(activeReport, response.status, null));
      } catch { recordProgressResponse(activeReport, response.status, null); }
    };
    if (report) inspectResponse(report);
    if (reportPromise) reportPromise.then(inspectResponse);

    if (billingContextPromise && response.ok) {
      let questionPromise = Promise.resolve(null);
      try { questionPromise = response.clone().json().catch(() => null); } catch (_) {}
      Promise.all([billingContextPromise, questionPromise]).then(([context, data]) =>
        acceptBillingContext(enrichBillingContext(context, parseExamQuestionHints(data), data?.data?.list), examRequest)).catch(() => {});
    }

    return response;
  };

  const nativeOpen = XMLHttpRequest.prototype.open;
  const nativeSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function(method, url) {
    const result = nativeOpen.apply(this, arguments);
    this.__examMethod = method;
    this.__examUrl = url;
    observeHenanHlsUrl(url);
    const context = { method, url, report: null, examRequest: null, examSubmitRequest: null,
      examSubmitObserved: false, courseInfoPatched: false };
    progressXHRContexts.set(this, context);
    if (isHenanCourseInfoRequest(url, method)) {
      this.addEventListener('readystatechange', () => patchHenanXhrCourseInfo(this, context));
    }
    return result;
  };

  XMLHttpRequest.prototype.send = function() {
    const requestContext = progressXHRContexts.get(this);
    if (requestContext) trackInitialLesson(requestContext.url, requestContext.method, arguments[0]);
    if (requestContext && isHenanApiRequest(requestContext.url)) captureHenanMemberId(arguments[0]);
    if (requestContext && observeHenanHlsUrl(requestContext.url) && !henanHlsXHRObserved.has(this)) {
      henanHlsXHRObserved.add(this);
      this.addEventListener('load', () => observeHenanHlsResponse(requestContext.url, this.status));
    }
    if (requestContext && isTargetRequest(requestContext.url, requestContext.method)) {
      requestContext.examRequest = captureExamRequest();
      requestContext.billingContext = parseBillingContext(arguments[0]);
    }
    if (requestContext && isHenanExamSubmitRequest(requestContext.url, requestContext.method)) {
      requestContext.examSubmitRequest = captureExamRequest();
      if (!requestContext.examSubmitObserved) {
        requestContext.examSubmitObserved = true;
        this.addEventListener('load', () => inspectHenanExamSubmitXhrResponse(this, requestContext));
      }
    }
    try {
      const context = progressXHRContexts.get(this);
      const detail = context && describeProgressRequest(context.url, context.method, arguments[0]);
      if (detail) {
        context.report = startProgressRequest(detail, 'XHR');
        if (!progressXHRObserved.has(this)) {
          progressXHRObserved.add(this);
          this.addEventListener('loadend', () => {
            const report = progressXHRContexts.get(this)?.report;
            if (!report) return;
            let code = null;
            try {
              const data = this.responseType === 'json' ? this.response :
                !this.responseType || this.responseType === 'text' ? JSON.parse(this.responseText) : null;
              code = data?.code;
            } catch {}
            recordProgressResponse(report, this.status, code, this.status ? '' : 'xhr-network-error-or-abort');
          });
        }
      }
    } catch {}
    if (isTargetRequest(this.__examUrl, this.__examMethod) && !examXHRObserved.has(this)) {
      examXHRObserved.add(this);
      this.addEventListener('load', () => {
        const context = progressXHRContexts.get(this);
        if (!context || !isTargetRequest(context.url, context.method)) return;
        if (!isCurrentExamResponse(context.examRequest)) return;
        if (this.status >= 200 && this.status < 300) {
          let hints = null, rawQuestions = null;
          try {
            const document = this.responseType === 'json' ? this.response :
              !this.responseType || this.responseType === 'text' ? JSON.parse(this.responseText) : null;
            hints = parseExamQuestionHints(document);
            rawQuestions = document?.data?.list;
          } catch (_) {}
          acceptBillingContext(enrichBillingContext(context.billingContext, hints, rawQuestions), context.examRequest);
        }
      });
    }

    try { return nativeSend.apply(this, arguments); }
    catch (error) {
      const report = progressXHRContexts.get(this)?.report;
      if (report) recordProgressResponse(report, 0, null, 'xhr-send-threw');
      throw error;
    }
  };

  let lastMainTickAt = diagnosticNow();
  function runMainMaintenance(trigger = 'window') {
    syncCourseScope();
    ensureBillingPanel();
    if (billingPrefetch && isExamPage()) {
      const pending = billingPrefetch;
      billingPrefetch = null;
      acceptBillingContext(pending.context, pending.request);
    }
    if (backgroundPageHidden) return;
    const effectiveNow = diagnosticNow();
    if (effectiveNow - antiFreezeLastEffectiveTickAt < 1500) {
      antiFreezeDiagnostic.maintenanceCoalesced++; return;
    }
    antiFreezeLastEffectiveTickAt = effectiveNow;
    antiFreezeDiagnostic.maintenanceRuns++; 
    // 在本轮扫描可能清空当前视频前，保留实际媒体末值。
    updateAntiFreezeWindow();
    const tickNow = diagnosticNow();
    const tickGapMs = Math.max(0, tickNow - lastMainTickAt);
    lastMainTickAt = tickNow;
    if (tickGapMs > 5500) {
      lifecycleDiagnostic.longTickCount++;
      lifecycleDiagnostic.lastTickGapMs = tickGapMs;
      lifecycleDiagnostic.maxTickGapMs = Math.max(lifecycleDiagnostic.maxTickGapMs, tickGapMs);
      recordPlaybackDiagnostic('后台主调度延迟', currentVideo, { tickGapMs });
    }
    observeDiagnosticPopupState();
    checkHenanStreamHealth();
    syncCourseVolumeBySlider(currentVideo);
    recordPlaybackDiagnostic('播放采样');
    scanCoursePage();
    // 本轮已经扫描课程；恢复微任务只复查考试/暂停，不再重复扫描课程列表。
    if (tickGapMs > 5500) scheduleLifecycleRecheck('主调度间隔延长', true);
    scheduleBackgroundVideoRecovery(currentVideo);
    syncBackgroundKeepalive('主调度复查:' + trigger);
    keepaliveDiagnosticMaintenance();
  }
  let maintenanceTimer = null, examTimer = null;
  function startMainTimers() {
    if (maintenanceTimer !== null) return;
    maintenanceTimer = setInterval(() => runMainMaintenance('window'), 2000);
    examTimer = setInterval(() => requestExamFlow('定时复查'), 2000);
  }
  startMainTimers();
  window.addEventListener('pageshow', startMainTimers);

  setupPopupVideoRecovery();
  setupCheckinSliderHider();
  window.addEventListener('pagehide', () => {
    clearInterval(maintenanceTimer);
    clearInterval(examTimer);
    maintenanceTimer = examTimer = null;
    if (automationStarted && !manualPaused) rememberHenanAutomationResume();
    persistKeepaliveRound('pagehide', true);
  });
  window.addEventListener('DOMContentLoaded', scanCoursePage);
  window.addEventListener('DOMContentLoaded', setupPopupVideoRecovery);
  window.addEventListener('DOMContentLoaded', () => requestExamFlow('DOM就绪'));
  window.addEventListener('hashchange', () => {
    syncCourseScope();
    initialStudyHash = '';
    initialLesson = null;
    syncBillingPageVisibility();
    invalidatePlaybackAttempts('路由变化');
    syncExamSession();
    requestExamFlow('考试路由变化');
    syncBackgroundKeepalive('路由变化');
  });
  document.addEventListener('resume', () => requestExamFlow('页面恢复'), true);
  document.addEventListener('fullscreenchange', () => recordPlaybackDiagnostic('fullscreenchange', currentVideo), true);
})();
