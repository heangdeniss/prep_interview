/* PrepDeck — Client-side Interview Prep Workspace (Zero Dependencies) */
(function () {
  'use strict';

  var STORAGE_KEY = 'prepdeck_data_v1';
  var SYNC_KEY = 'prepdeck_gh_sync_v1';
  var IDB_NAME = 'PrepDeckDB';
  var IDB_STORE = 'kv';
  var THEME_KEY = 'prepdeck_theme';
  var TP_FONT_KEY = 'prepdeck_tp_font';
  var DEFAULT_WPM = 130;
  var DEFAULT_SYNC = {
    repo: 'heangdeniss/prep_interview',
    branch: 'main',
    path: 'docs/data.json',
    token: ''
  };

  var PREP_SECTIONS = [
    {
      key: 'roleOverview',
      title: 'Role Responsibilities',
      subtitle: 'Role overview & core expectations',
      cardQuestion: function (c) {
        return 'What are the key responsibilities for ' + c.role + ' at ' + c.company + '?';
      }
    },
    {
      key: 'domainContext',
      title: 'What the Company / Product Does',
      subtitle: 'Domain context & tracked systems',
      cardQuestion: function (c) {
        return 'What does ' + c.company + ' build or track in this domain?';
      }
    },
    {
      key: 'whyCompany',
      title: 'Why This Company?',
      subtitle: 'Motivation, fit & career alignment',
      cardQuestion: function (c) {
        return 'Why do you want to join ' + c.company + '?';
      }
    },
    {
      key: 'customNotes',
      title: 'Custom Notes & Technical Questions',
      subtitle: 'Markdown bullets, formulas & checklists',
      cardQuestion: null
    }
  ];

  function uid(prefix) {
    return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }

  function createDefaultState() {
    var defaultIntro = [
      'First, thank you for calling and giving me this opportunity.',
      "So, my name is HEANG Denis. I'm 22 years old. I am currently a final-year student majoring in Data Science at the Institute of Technology of Cambodia, and I live in Takhmao town.",
      'My background focuses on Data Analysis, Data Engineering, AI, and Machine Learning.',
      'I also have practical experience as a Data Analyst Intern at the Ministry of Post and Telecommunications, where I was responsible for Student and Teacher survey data under the Community Tech Center (CTC) using Power BI, Power Query, and Python.',
      'Besides my internship, I have developed several academic and personal projects. Through these experiences, I have built strong skills in Python, SQL, data processing, Feature Engineering, and AI technologies.',
      'I am interested in joining Chip Mong because I want to apply my technical knowledge to real business problems, particularly in data analysis, business intelligence, and AI solutions. I am eager to learn, contribute to the team, and grow professionally. Thank you.'
    ].join('\n\n');

    var roleOverview = [
      "- Extract data from the bank's core systems, build reports and dashboards, and ensure high data quality (no duplicates or missing values).",
      '- Turn transaction and customer records into actionable insights that help business teams make faster, data-driven decisions.'
    ].join('\n');

    var domainContext = [
      '- Digital banking and payment transactions: KHQR scans, mobile app transfers, bill payments, mobile top-ups, card swipes, and ATM withdrawals—along with timestamps, transaction amounts, and customer behavior metrics.'
    ].join('\n');

    var whyCompany = [
      '- One of Cambodia’s fastest-growing digital banks, offering huge potential to apply analytics to improve customer-facing financial services.',
      '- Starting through the **Young Banker Program** provides structured mentorship and hands-on experience to build a strong long-term career.'
    ].join('\n');

    var customNotes = [
      '### Technical Topics to Review',
      '- [ ] SQL deduplication (`ROW_NUMBER`, `GROUP BY`, `HAVING COUNT(*) > 1`) and `NULL` handling',
      '- [ ] Power BI & Power Query: clean data models, DAX KPIs, and executive dashboards',
      '- [ ] Python (`pandas`): cleaning survey & transaction records and feature engineering',
      '',
      '### Questions to Ask the Interviewer',
      '- What digital banking metrics (such as KHQR adoption or app activity) matter most to the team right now?',
      '- How is mentorship structured during the Young Banker Program?'
    ].join('\n');

    var companyId = 'cmb_data_analyst';

    return {
      version: 1,
      updatedAt: 0,
      activeCompanyId: companyId,
      companies: [
        {
          id: companyId,
          company: 'Chip Mong Bank',
          role: 'Data Analyst (Young Banker Program)',
          intro: defaultIntro,
          sections: {
            roleOverview: roleOverview,
            domainContext: domainContext,
            whyCompany: whyCompany,
            customNotes: customNotes
          },
          checklist: [
            { id: 'chk_1', text: 'Practice self-introduction aloud (~130 WPM)', done: false },
            { id: 'chk_2', text: 'Review core Data Analyst responsibilities & data quality checks', done: false },
            { id: 'chk_3', text: 'Recall KHQR, mobile transfer, bill pay & ATM data fields', done: false },
            { id: 'chk_4', text: 'Complete one full Q&A flashcard drill', done: false }
          ],
          flashcards: [
            {
              id: 'fc_intro',
              sourceKey: 'intro',
              question: 'Tell me about yourself.',
              answer: defaultIntro,
              mastered: false
            },
            {
              id: 'fc_role',
              sourceKey: 'roleOverview',
              question: 'What are the core responsibilities of a Data Analyst at Chip Mong Bank?',
              answer: roleOverview,
              mastered: false
            },
            {
              id: 'fc_domain',
              sourceKey: 'domainContext',
              question: 'What banking data and digital transactions does the system track?',
              answer: domainContext,
              mastered: false
            },
            {
              id: 'fc_why',
              sourceKey: 'whyCompany',
              question: 'Why do you want to join Chip Mong Bank and the Young Banker Program?',
              answer: whyCompany,
              mastered: false
            },
            {
              id: 'fc_quality',
              sourceKey: null,
              question: 'How would you ensure high data quality on banking transaction tables?',
              answer: [
                '- Check primary/transaction IDs for duplicates (`GROUP BY` / `ROW_NUMBER`).',
                '- Audit `NULL` or malformed timestamps, amounts, and account references.',
                '- Validate outliers (negative amounts, future timestamps) and reconcile totals against core banking reports before building dashboards.'
              ].join('\n'),
              mastered: false
            }
          ]
        }
      ]
    };
  }

  /* ========================================================================
     Pure Utilities (Formatting, Markdown, Search, Validation)
     ======================================================================== */

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function countWords(text) {
    var trimmed = String(text || '').trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }

  function estimateSeconds(words, wpm) {
    var rate = wpm || DEFAULT_WPM;
    if (!words) return 0;
    return Math.max(1, Math.round((words / rate) * 60));
  }

  function formatDuration(totalSeconds) {
    if (!totalSeconds) return '0s';
    var mins = Math.floor(totalSeconds / 60);
    var secs = totalSeconds % 60;
    if (mins === 0) return secs + 's';
    return mins + 'm ' + secs + 's';
  }

  function formatClock(totalSeconds) {
    var mins = Math.floor(totalSeconds / 60);
    var secs = totalSeconds % 60;
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }

  function formatInlineMarkdown(escapedText) {
    // Split on inline code spans first so bold/italic never corrupts code content.
    return escapedText
      .split(/(`[^`]+`)/g)
      .map(function (segment) {
        if (segment.length >= 2 && segment[0] === '`' && segment[segment.length - 1] === '`') {
          return '<code>' + segment.slice(1, -1) + '</code>';
        }
        return segment
          .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
          .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
      })
      .join('');
  }

  // Safe Markdown subset: headings, bullets, ordered lists, task checkboxes, blockquotes, inline bold/italic/code.
  function renderMarkdown(rawText, sectionKey) {
    var text = String(rawText || '').replace(/\r\n/g, '\n');
    if (!text.trim()) {
      return '<p class="empty-note" style="color:var(--text-muted)">No notes yet. Click Edit to add details.</p>';
    }

    var lines = text.split('\n');
    var html = [];
    var listType = null; // 'ul' | 'ol' | 'check'
    var checkIndex = 0;

    function closeList() {
      if (!listType) return;
      html.push(listType === 'ol' ? '</ol>' : '</ul>');
      listType = null;
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var trimmed = line.trim();

      if (!trimmed) {
        closeList();
        continue;
      }

      var checkMatch = line.match(/^\s*[-*]\s+\[([ xX])\]\s+(.*)$/);
      if (checkMatch) {
        if (listType !== 'check') {
          closeList();
          html.push('<ul class="md-checklist">');
          listType = 'check';
        }
        var checked = checkMatch[1].toLowerCase() === 'x';
        var itemText = formatInlineMarkdown(escapeHtml(checkMatch[2]));
        var dataAttrs = sectionKey
          ? ' data-md-section="' + escapeHtml(sectionKey) + '" data-md-check="' + checkIndex + '"'
          : '';
        html.push(
          '<li class="md-check-item' +
            (checked ? ' is-checked' : '') +
            '"><input type="checkbox"' +
            (checked ? ' checked' : '') +
            dataAttrs +
            '><span>' +
            itemText +
            '</span></li>'
        );
        checkIndex++;
        continue;
      }

      var ulMatch = line.match(/^\s*[-*]\s+(.*)$/);
      if (ulMatch) {
        if (listType !== 'ul') {
          closeList();
          html.push('<ul>');
          listType = 'ul';
        }
        html.push('<li>' + formatInlineMarkdown(escapeHtml(ulMatch[1])) + '</li>');
        continue;
      }

      var olMatch = line.match(/^\s*\d+\.\s+(.*)$/);
      if (olMatch) {
        if (listType !== 'ol') {
          closeList();
          html.push('<ol>');
          listType = 'ol';
        }
        html.push('<li>' + formatInlineMarkdown(escapeHtml(olMatch[1])) + '</li>');
        continue;
      }

      closeList();

      var headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
      if (headingMatch) {
        var level = headingMatch[1].length;
        html.push('<h' + level + '>' + formatInlineMarkdown(escapeHtml(headingMatch[2])) + '</h' + level + '>');
        continue;
      }

      var quoteMatch = line.match(/^>\s?(.*)$/);
      if (quoteMatch) {
        html.push('<blockquote>' + formatInlineMarkdown(escapeHtml(quoteMatch[1])) + '</blockquote>');
        continue;
      }

      html.push('<p>' + formatInlineMarkdown(escapeHtml(trimmed)) + '</p>');
    }

    closeList();
    return html.join('');
  }

  function toggleMarkdownCheckbox(rawText, targetIndex) {
    var lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
    var idx = 0;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(\s*[-*]\s+\[)([ xX])(\]\s+.*)$/);
      if (m) {
        if (idx === targetIndex) {
          var nextMark = m[2].toLowerCase() === 'x' ? ' ' : 'x';
          lines[i] = m[1] + nextMark + m[3];
          return lines.join('\n');
        }
        idx++;
      }
    }
    return rawText;
  }

  function searchCompany(company, query) {
    var q = String(query || '').trim().toLowerCase();
    if (!q) return { total: 0, intro: false, sections: {}, checklist: 0, cards: [] };

    var introMatch = company.intro.toLowerCase().indexOf(q) !== -1;
    var sectionMatches = {};
    var sectionCount = 0;

    PREP_SECTIONS.forEach(function (s) {
      var val = (company.sections && company.sections[s.key]) || '';
      var matched = val.toLowerCase().indexOf(q) !== -1 || s.title.toLowerCase().indexOf(q) !== -1;
      sectionMatches[s.key] = matched;
      if (matched) sectionCount++;
    });

    var checklistMatches = (company.checklist || []).filter(function (item) {
      return item.text.toLowerCase().indexOf(q) !== -1;
    }).length;

    var cardMatches = (company.flashcards || []).filter(function (card) {
      return (
        card.question.toLowerCase().indexOf(q) !== -1 ||
        card.answer.toLowerCase().indexOf(q) !== -1
      );
    });

    var titleMatch =
      company.company.toLowerCase().indexOf(q) !== -1 ||
      company.role.toLowerCase().indexOf(q) !== -1;

    return {
      total: (introMatch ? 1 : 0) + sectionCount + checklistMatches + cardMatches.length + (titleMatch ? 1 : 0),
      intro: introMatch,
      sections: sectionMatches,
      sectionCount: sectionCount,
      checklist: checklistMatches,
      cards: cardMatches
    };
  }

  function normalizeCompany(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var companyName = String(raw.company || '').trim();
    var roleName = String(raw.role || '').trim();
    if (!companyName || !roleName) return null;

    var rawSections = raw.sections && typeof raw.sections === 'object' ? raw.sections : {};
    var sections = {
      roleOverview: typeof rawSections.roleOverview === 'string' ? rawSections.roleOverview : '',
      domainContext: typeof rawSections.domainContext === 'string' ? rawSections.domainContext : '',
      whyCompany: typeof rawSections.whyCompany === 'string' ? rawSections.whyCompany : '',
      customNotes: typeof rawSections.customNotes === 'string' ? rawSections.customNotes : ''
    };

    var checklist = Array.isArray(raw.checklist)
      ? raw.checklist
          .filter(function (c) { return c && typeof c.text === 'string' && c.text.trim(); })
          .map(function (c) {
            return {
              id: typeof c.id === 'string' && c.id ? c.id : uid('chk'),
              text: c.text.trim(),
              done: Boolean(c.done)
            };
          })
      : [];

    var flashcards = Array.isArray(raw.flashcards)
      ? raw.flashcards
          .filter(function (f) { return f && typeof f.question === 'string' && f.question.trim(); })
          .map(function (f) {
            return {
              id: typeof f.id === 'string' && f.id ? f.id : uid('fc'),
              sourceKey: typeof f.sourceKey === 'string' ? f.sourceKey : null,
              question: f.question.trim(),
              answer: typeof f.answer === 'string' ? f.answer : '',
              mastered: Boolean(f.mastered)
            };
          })
      : [];

    return {
      id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : uid('co'),
      company: companyName,
      role: roleName,
      intro: typeof raw.intro === 'string' ? raw.intro : '',
      sections: sections,
      checklist: checklist,
      flashcards: flashcards
    };
  }

  function validateImportedData(parsed) {
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.companies)) {
      return { ok: false, error: 'Invalid backup format: missing "companies" list.' };
    }
    var seenIds = Object.create(null);
    var companies = [];
    for (var i = 0; i < parsed.companies.length; i++) {
      var normalized = normalizeCompany(parsed.companies[i]);
      if (!normalized) continue;
      if (seenIds[normalized.id]) normalized.id = uid('co');
      seenIds[normalized.id] = true;
      companies.push(normalized);
    }
    if (companies.length === 0) {
      return { ok: false, error: 'No valid company entries found in JSON file.' };
    }
    var activeId = companies.some(function (c) { return c.id === parsed.activeCompanyId; })
      ? parsed.activeCompanyId
      : companies[0].id;

    var updatedAt = typeof parsed.updatedAt === 'number' && isFinite(parsed.updatedAt) && parsed.updatedAt >= 0
      ? parsed.updatedAt
      : (parsed.exportedAt && !isNaN(Date.parse(parsed.exportedAt)) ? Date.parse(parsed.exportedAt) : 0);

    return {
      ok: true,
      data: {
        version: 1,
        updatedAt: updatedAt,
        activeCompanyId: activeId,
        companies: companies
      }
    };
  }

  function utf8ToBase64(str) {
    var bytes = new TextEncoder().encode(String(str));
    var binary = '';
    for (var i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }

  function base64ToUtf8(b64) {
    var binary = atob(String(b64).replace(/\s+/g, ''));
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function syncPrepFlashcards(company) {
    var existingBySource = Object.create(null);
    company.flashcards.forEach(function (card) {
      if (card.sourceKey) existingBySource[card.sourceKey] = card;
    });

    var specs = [
      {
        sourceKey: 'intro',
        question: 'Tell me about yourself.',
        answer: company.intro
      }
    ];

    PREP_SECTIONS.forEach(function (s) {
      if (!s.cardQuestion) return;
      specs.push({
        sourceKey: s.key,
        question: s.cardQuestion(company),
        answer: company.sections[s.key] || ''
      });
    });

    var added = 0;
    var updated = 0;

    specs.forEach(function (spec) {
      if (!spec.answer.trim()) return;
      var current = existingBySource[spec.sourceKey];
      if (current) {
        if (current.answer !== spec.answer) {
          current.answer = spec.answer;
          updated++;
        }
      } else {
        company.flashcards.push({
          id: uid('fc'),
          sourceKey: spec.sourceKey,
          question: spec.question,
          answer: spec.answer,
          mastered: false
        });
        added++;
      }
    });

    return { added: added, updated: updated };
  }

  // Expose pure helpers for Node self-checks without affecting browser runtime.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      createDefaultState: createDefaultState,
      countWords: countWords,
      estimateSeconds: estimateSeconds,
      formatDuration: formatDuration,
      formatClock: formatClock,
      renderMarkdown: renderMarkdown,
      toggleMarkdownCheckbox: toggleMarkdownCheckbox,
      searchCompany: searchCompany,
      validateImportedData: validateImportedData,
      syncPrepFlashcards: syncPrepFlashcards,
      utf8ToBase64: utf8ToBase64,
      base64ToUtf8: base64ToUtf8
    };
  }

  if (typeof document === 'undefined') return;

  /* ========================================================================
     Frontend Database (IndexedDB + localStorage) & GitHub Cross-Device Sync
     ======================================================================== */

  var idbPromise = null;

  function openLocalDb() {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    if (idbPromise) return idbPromise;
    idbPromise = new Promise(function (resolve) {
      try {
        var req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
      } catch (e) {
        resolve(null);
      }
    });
    return idbPromise;
  }

  function idbWriteState(data) {
    openLocalDb().then(function (db) {
      if (!db) return;
      try {
        var tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(data, STORAGE_KEY);
      } catch (e) {}
    });
  }

  function idbReadState() {
    return openLocalDb().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(IDB_STORE, 'readonly');
          var req = tx.objectStore(IDB_STORE).get(STORAGE_KEY);
          req.onsuccess = function () { resolve(req.result || null); };
          req.onerror = function () { resolve(null); };
        } catch (e) {
          resolve(null);
        }
      });
    });
  }

  function loadSyncConfig() {
    try {
      var raw = localStorage.getItem(SYNC_KEY);
      if (raw) {
        var cfg = JSON.parse(raw);
        if (cfg && typeof cfg === 'object') {
          return {
            repo: String(cfg.repo || DEFAULT_SYNC.repo).trim(),
            branch: String(cfg.branch || DEFAULT_SYNC.branch).trim(),
            path: String(cfg.path || DEFAULT_SYNC.path).trim(),
            token: String(cfg.token || '').trim()
          };
        }
      }
    } catch (e) {}
    return Object.assign({}, DEFAULT_SYNC);
  }

  function saveSyncConfig(cfg) {
    syncCfg = cfg;
    try {
      localStorage.setItem(SYNC_KEY, JSON.stringify(cfg));
    } catch (e) {}
  }

  var syncCfg = loadSyncConfig();
  var syncRuntime = {
    sha: null,
    debounceTimer: null,
    inFlight: false,
    pendingPush: false,
    lastPullAt: 0
  };

  function isCloudConfigured() {
    return Boolean(syncCfg.token && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(syncCfg.repo) && syncCfg.path);
  }

  function setSyncBadge(mode, text) {
    if (!els || !els.syncDot || !els.syncLabel) return;
    els.syncDot.className = 'sync-dot' + (mode ? ' is-' + mode : '');
    els.syncLabel.textContent = text;
  }

  function githubContentUrl() {
    var cleanPath = syncCfg.path.replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
    return 'https://api.github.com/repos/' + syncCfg.repo + '/contents/' + cleanPath;
  }

  function githubHeaders(withJson) {
    var h = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      Authorization: 'Bearer ' + syncCfg.token
    };
    if (withJson) h['Content-Type'] = 'application/json';
    return h;
  }

  function readGithubError(resp) {
    return resp.json()
      .then(function (d) {
        var msg = d && d.message ? d.message : '';
        return 'HTTP ' + resp.status + (msg ? ': ' + msg : '');
      })
      .catch(function () {
        return 'HTTP ' + resp.status;
      });
  }

  function adoptRemoteState(remoteData) {
    state = remoteData;
    ui.introEditing = false;
    ui.editingSections = Object.create(null);
    ui.flipIndex = 0;
    ui.isFlipped = false;
    saveState(state, { skipCloud: true, preserveTimestamp: true });
    renderAll();
  }

  function pullFromCloud(manual) {
    syncRuntime.lastPullAt = Date.now();

    if (!isCloudConfigured()) {
      // Read-only auto-pull from ./data.json when hosted over HTTP(S) (e.g. GitHub Pages)
      if (location.protocol === 'http:' || location.protocol === 'https:') {
        fetch('./data.json?t=' + Date.now(), { cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (json) {
            if (!json) return;
            var res = validateImportedData(json);
            if (res.ok && res.data.updatedAt > (state.updatedAt || 0)) {
              adoptRemoteState(res.data);
              showToast('Loaded latest notes from data.json.');
            }
          })
          .catch(function () {});
      }
      setSyncBadge('', 'Cloud Sync: Local DB');
      return Promise.resolve();
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setSyncBadge('', 'Cloud Sync: Offline');
      return Promise.resolve();
    }

    setSyncBadge('syncing', 'Cloud Sync: Syncing…');
    var url = githubContentUrl() + '?ref=' + encodeURIComponent(syncCfg.branch);

    return fetch(url, { headers: githubHeaders(false), cache: 'no-store' })
      .then(function (resp) {
        if (resp.status === 404) {
          syncRuntime.sha = null;
          return pushToCloud(false);
        }
        if (!resp.ok) {
          return readGithubError(resp).then(function (msg) { throw new Error(msg); });
        }
        return resp.json().then(function (fileObj) {
          syncRuntime.sha = fileObj.sha || null;
          var parsed = JSON.parse(base64ToUtf8(fileObj.content || ''));
          var res = validateImportedData(parsed);
          if (!res.ok) throw new Error(res.error);

          var remoteTs = res.data.updatedAt || 0;
          var localTs = state.updatedAt || 0;

          if (remoteTs > localTs) {
            adoptRemoteState(res.data);
            setSyncBadge('synced', 'Cloud Sync: Synced');
            if (manual) showToast('Pulled latest notes from GitHub.');
          } else if (localTs > remoteTs && localTs > 0) {
            return pushToCloud(false).then(function () {
              if (manual) showToast('Pushed local notes to GitHub.');
            });
          } else {
            setSyncBadge('synced', 'Cloud Sync: Synced');
            if (manual) showToast('Already up to date.');
          }
        });
      })
      .catch(function (err) {
        setSyncBadge('error', 'Cloud Sync: Error');
        if (manual) showToast('Sync failed (' + err.message + '). Check repo & token.', true);
      });
  }

  function scheduleCloudPush() {
    if (!isCloudConfigured()) return;
    setSyncBadge('syncing', 'Cloud Sync: Saving…');
    clearTimeout(syncRuntime.debounceTimer);
    syncRuntime.debounceTimer = setTimeout(function () {
      pushToCloud(false);
    }, 1400);
  }

  function fetchRemoteSha() {
    var url = githubContentUrl() + '?ref=' + encodeURIComponent(syncCfg.branch);
    return fetch(url, { headers: githubHeaders(false), cache: 'no-store' })
      .then(function (resp) {
        if (resp.status === 404) return null;
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        return resp.json().then(function (d) { return d.sha || null; });
      });
  }

  function pushToCloud(retried) {
    if (!isCloudConfigured()) return Promise.resolve();
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setSyncBadge('', 'Cloud Sync: Offline');
      return Promise.resolve();
    }
    if (syncRuntime.inFlight) {
      syncRuntime.pendingPush = true;
      return Promise.resolve();
    }

    syncRuntime.inFlight = true;
    setSyncBadge('syncing', 'Cloud Sync: Saving…');

    var ensureSha = syncRuntime.sha ? Promise.resolve(syncRuntime.sha) : fetchRemoteSha();

    return ensureSha
      .then(function (sha) {
        syncRuntime.sha = sha;
        var payload = {
          message: 'Sync PrepDeck notes',
          content: utf8ToBase64(JSON.stringify(state, null, 2) + '\n'),
          branch: syncCfg.branch
        };
        if (sha) payload.sha = sha;

        return fetch(githubContentUrl(), {
          method: 'PUT',
          headers: githubHeaders(true),
          body: JSON.stringify(payload)
        });
      })
      .then(function (resp) {
        if (resp.status === 409 && !retried) {
          syncRuntime.sha = null;
          syncRuntime.inFlight = false;
          return pushToCloud(true);
        }
        if (!resp.ok) {
          return readGithubError(resp).then(function (msg) { throw new Error(msg); });
        }
        return resp.json().then(function (res) {
          if (res && res.content && res.content.sha) syncRuntime.sha = res.content.sha;
          setSyncBadge('synced', 'Cloud Sync: Synced');
        });
      })
      .catch(function (err) {
        setSyncBadge('error', 'Cloud Sync: Error');
        showToast('Cloud save failed (' + err.message + '). Saved locally.', true);
      })
      .finally(function () {
        syncRuntime.inFlight = false;
        if (syncRuntime.pendingPush) {
          syncRuntime.pendingPush = false;
          pushToCloud(false);
        }
      });
  }

  /* ========================================================================
     Browser Application State & Storage
     ======================================================================== */

  var state = loadState();
  var ui = {
    activeTab: 'intro',
    searchQuery: '',
    introEditing: false,
    editingSections: Object.create(null),
    drillMode: 'flip', // 'flip' | 'list'
    flipIndex: 0,
    isFlipped: false,
    companyModalMode: 'add', // 'add' | 'edit'
    editingCardId: null,
    stopwatchSeconds: 0,
    stopwatchTimer: null,
    tpFontSize: loadNumber(TP_FONT_KEY, 28, 18, 46),
    tpScrolling: false,
    tpScrollRaf: null,
    tpLastFrame: 0,
    tpScrollAccum: 0,
    toastTimer: null
  };

  function loadNumber(key, fallback, min, max) {
    try {
      var val = parseInt(localStorage.getItem(key), 10);
      if (!isNaN(val) && val >= min && val <= max) return val;
    } catch (e) {}
    return fallback;
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var result = validateImportedData(JSON.parse(raw));
        if (result.ok) return result.data;
      }
    } catch (e) {}
    return createDefaultState();
  }

  function saveState(nextState, opts) {
    var target = nextState || state;
    var options = opts || {};
    if (!options.preserveTimestamp) {
      target.updatedAt = Date.now();
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(target));
    } catch (e) {
      if (els && els.toast) showToast('Storage unavailable — edits kept in memory only.', true);
    }
    idbWriteState(target);
    if (!options.skipCloud) scheduleCloudPush();
  }

  function getActiveCompany() {
    for (var i = 0; i < state.companies.length; i++) {
      if (state.companies[i].id === state.activeCompanyId) return state.companies[i];
    }
    state.activeCompanyId = state.companies[0].id;
    return state.companies[0];
  }

  /* ========================================================================
     DOM References
     ======================================================================== */

  var els = {
    sidebar: document.getElementById('sidebar'),
    sidebarBackdrop: document.getElementById('sidebar-backdrop'),
    btnSidebarToggle: document.getElementById('btn-sidebar-toggle'),
    btnSidebarClose: document.getElementById('btn-sidebar-close'),
    mobileCompanyTitle: document.getElementById('mobile-company-title'),
    globalSearch: document.getElementById('global-search'),
    btnClearSearch: document.getElementById('btn-clear-search'),
    companyList: document.getElementById('company-list'),
    btnAddCompany: document.getElementById('btn-add-company'),
    btnEditCompany: document.getElementById('btn-edit-company'),
    btnDeleteCompany: document.getElementById('btn-delete-company'),
    btnTheme: document.getElementById('btn-theme'),
    btnThemeMobile: document.getElementById('btn-theme-mobile'),
    themeLabel: document.getElementById('theme-label'),
    btnSync: document.getElementById('btn-sync'),
    syncDot: document.getElementById('sync-dot'),
    syncLabel: document.getElementById('sync-label'),
    dialogSync: document.getElementById('dialog-sync'),
    formSync: document.getElementById('form-sync'),
    inputSyncRepo: document.getElementById('input-sync-repo'),
    inputSyncBranch: document.getElementById('input-sync-branch'),
    inputSyncPath: document.getElementById('input-sync-path'),
    inputSyncToken: document.getElementById('input-sync-token'),
    btnTokenPaste: document.getElementById('btn-token-paste'),
    btnTokenToggle: document.getElementById('btn-token-toggle'),
    btnSyncDisconnect: document.getElementById('btn-sync-disconnect'),
    btnSyncNow: document.getElementById('btn-sync-now'),
    btnExport: document.getElementById('btn-export'),
    btnImport: document.getElementById('btn-import'),
    fileImport: document.getElementById('file-import'),
    btnReset: document.getElementById('btn-reset'),
    activeCompanyName: document.getElementById('active-company-name'),
    activeCompanyRole: document.getElementById('active-company-role'),
    tabs: Array.prototype.slice.call(document.querySelectorAll('.tab')),
    tabPanels: {
      intro: document.getElementById('panel-intro'),
      prep: document.getElementById('panel-prep'),
      drill: document.getElementById('panel-drill')
    },
    tabDrillCount: document.getElementById('tab-drill-count'),
    searchBanner: document.getElementById('search-banner'),
    searchBannerText: document.getElementById('search-banner-text'),
    searchBannerChips: document.getElementById('search-banner-chips'),
    introStats: document.getElementById('intro-stats'),
    stopwatchDisplay: document.getElementById('stopwatch-display'),
    btnStopwatchToggle: document.getElementById('btn-stopwatch-toggle'),
    btnStopwatchReset: document.getElementById('btn-stopwatch-reset'),
    btnIntroEdit: document.getElementById('btn-intro-edit'),
    btnTeleprompter: document.getElementById('btn-teleprompter'),
    introReadView: document.getElementById('intro-read-view'),
    introEditView: document.getElementById('intro-edit-view'),
    introTextarea: document.getElementById('intro-textarea'),
    prepCardsGrid: document.getElementById('prep-cards-grid'),
    checklistProgress: document.getElementById('checklist-progress'),
    checklistItems: document.getElementById('checklist-items'),
    checklistForm: document.getElementById('checklist-form'),
    checklistInput: document.getElementById('checklist-input'),
    btnModeFlip: document.getElementById('btn-mode-flip'),
    btnModeList: document.getElementById('btn-mode-list'),
    drillProgress: document.getElementById('drill-progress'),
    btnDrillShuffle: document.getElementById('btn-drill-shuffle'),
    btnDrillSync: document.getElementById('btn-drill-sync'),
    btnDrillReset: document.getElementById('btn-drill-reset'),
    btnAddCard: document.getElementById('btn-add-card'),
    drillFlipView: document.getElementById('drill-flip-view'),
    drillListView: document.getElementById('drill-list-view'),
    drillEmpty: document.getElementById('drill-empty'),
    drillEmptyText: document.getElementById('drill-empty-text'),
    btnEmptyAdd: document.getElementById('btn-empty-add'),
    flipCounter: document.getElementById('flip-counter'),
    btnFlipEdit: document.getElementById('btn-flip-edit'),
    btnFlipDelete: document.getElementById('btn-flip-delete'),
    flashcard: document.getElementById('flashcard'),
    flipQuestion: document.getElementById('flip-question'),
    flipAnswer: document.getElementById('flip-answer'),
    flipMasteredBadge: document.getElementById('flip-mastered-badge'),
    flipMasteredBadgeBack: document.getElementById('flip-mastered-badge-back'),
    btnFlipPrev: document.getElementById('btn-flip-prev'),
    btnFlipNext: document.getElementById('btn-flip-next'),
    btnFlipMastered: document.getElementById('btn-flip-mastered'),
    teleprompter: document.getElementById('teleprompter'),
    tpTitle: document.getElementById('tp-title'),
    tpFontDown: document.getElementById('tp-font-down'),
    tpFontUp: document.getElementById('tp-font-up'),
    tpFontSlider: document.getElementById('tp-font-slider'),
    tpFontLabel: document.getElementById('tp-font-label'),
    tpScrollToggle: document.getElementById('tp-scroll-toggle'),
    tpWpm: document.getElementById('tp-wpm'),
    tpTimer: document.getElementById('tp-timer'),
    tpTarget: document.getElementById('tp-target'),
    tpTimerToggle: document.getElementById('tp-timer-toggle'),
    tpTimerReset: document.getElementById('tp-timer-reset'),
    tpClose: document.getElementById('tp-close'),
    tpViewport: document.getElementById('tp-viewport'),
    tpScript: document.getElementById('tp-script'),
    dialogCompany: document.getElementById('dialog-company'),
    dialogCompanyTitle: document.getElementById('dialog-company-title'),
    formCompany: document.getElementById('form-company'),
    inputCompanyName: document.getElementById('input-company-name'),
    inputCompanyRole: document.getElementById('input-company-role'),
    dialogCard: document.getElementById('dialog-card'),
    dialogCardTitle: document.getElementById('dialog-card-title'),
    formCard: document.getElementById('form-card'),
    inputCardQuestion: document.getElementById('input-card-question'),
    inputCardAnswer: document.getElementById('input-card-answer'),
    toast: document.getElementById('toast')
  };

  /* ========================================================================
     DOM Text Highlighting (XSS-safe text-node walker)
     ======================================================================== */

  function highlightElement(root, query) {
    var q = String(query || '').trim();
    if (!q || !root) return;
    var qLower = q.toLowerCase();
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    var current;

    while ((current = walker.nextNode())) {
      var parent = current.parentNode;
      if (!parent || /^(SCRIPT|STYLE|TEXTAREA|INPUT|MARK)$/i.test(parent.nodeName)) continue;
      if (current.nodeValue && current.nodeValue.toLowerCase().indexOf(qLower) !== -1) {
        nodes.push(current);
      }
    }

    nodes.forEach(function (textNode) {
      var val = textNode.nodeValue;
      var lower = val.toLowerCase();
      var frag = document.createDocumentFragment();
      var pos = 0;
      var found;

      while ((found = lower.indexOf(qLower, pos)) !== -1) {
        if (found > pos) frag.appendChild(document.createTextNode(val.slice(pos, found)));
        var mark = document.createElement('mark');
        mark.className = 'hl';
        mark.textContent = val.slice(found, found + q.length);
        frag.appendChild(mark);
        pos = found + q.length;
      }

      if (pos < val.length) frag.appendChild(document.createTextNode(val.slice(pos)));
      textNode.parentNode.replaceChild(frag, textNode);
    });
  }

  /* ========================================================================
     Rendering
     ======================================================================== */

  function renderAll() {
    var company = getActiveCompany();
    renderThemeButton();
    renderCompanyList();
    renderWorkspaceHeader(company);
    renderSearchBanner(company);
    renderIntroPanel(company);
    renderPrepPanel(company);
    renderChecklist(company);
    renderDrillPanel(company);
  }

  function renderThemeButton() {
    var isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    els.themeLabel.textContent = isDark ? 'Light Mode' : 'Dark Mode';
  }

  function renderCompanyList() {
    var q = ui.searchQuery.trim();
    els.companyList.innerHTML = '';

    state.companies.forEach(function (c) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'company-item-btn' + (c.id === state.activeCompanyId ? ' is-active' : '');
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(c.id === state.activeCompanyId));

      var matchInfo = q ? searchCompany(c, q) : null;
      var badgeHtml = matchInfo && matchInfo.total > 0
        ? '<span class="match-badge">' + matchInfo.total + '</span>'
        : '';

      btn.innerHTML =
        '<div class="company-item-top">' +
          '<span class="company-item-name">' + escapeHtml(c.company) + '</span>' +
          badgeHtml +
        '</div>' +
        '<span class="company-item-role">' + escapeHtml(c.role) + '</span>';

      btn.addEventListener('click', function () {
        selectCompany(c.id);
        closeMobileSidebar();
      });

      li.appendChild(btn);
      els.companyList.appendChild(li);
    });
  }

  function renderWorkspaceHeader(company) {
    els.activeCompanyName.textContent = company.company;
    els.activeCompanyRole.textContent = company.role;
    els.mobileCompanyTitle.textContent = company.company + ' — ' + company.role;
    els.btnDeleteCompany.disabled = state.companies.length <= 1;
    els.btnDeleteCompany.title = state.companies.length <= 1
      ? 'Keep at least one role (use Reset to Default to restore)'
      : 'Delete this company entry';

    els.tabs.forEach(function (tab) {
      var active = tab.dataset.tab === ui.activeTab;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    Object.keys(els.tabPanels).forEach(function (key) {
      els.tabPanels[key].hidden = key !== ui.activeTab;
    });
  }

  function renderSearchBanner(activeCompany) {
    var q = ui.searchQuery.trim();
    els.btnClearSearch.hidden = !q;

    if (!q) {
      els.searchBanner.hidden = true;
      return;
    }

    els.searchBanner.hidden = false;
    var activeMatch = searchCompany(activeCompany, q);
    var parts = [];
    if (activeMatch.intro) parts.push('Self-Intro');
    if (activeMatch.sectionCount > 0) parts.push(activeMatch.sectionCount + ' prep card' + (activeMatch.sectionCount > 1 ? 's' : ''));
    if (activeMatch.checklist > 0) parts.push(activeMatch.checklist + ' checklist');
    if (activeMatch.cards.length > 0) parts.push(activeMatch.cards.length + ' Q&A card' + (activeMatch.cards.length > 1 ? 's' : ''));

    els.searchBannerText.textContent = parts.length
      ? 'Matches in ' + activeCompany.company + ': ' + parts.join(' · ')
      : 'No matches in ' + activeCompany.company + ' for "' + q + '"';

    els.searchBannerChips.innerHTML = '';

    // Quick jump buttons across tabs within current company
    if (activeMatch.intro && ui.activeTab !== 'intro') {
      els.searchBannerChips.appendChild(makeJumpChip('View Self-Intro', function () { setActiveTab('intro'); }));
    }
    if ((activeMatch.sectionCount > 0 || activeMatch.checklist > 0) && ui.activeTab !== 'prep') {
      els.searchBannerChips.appendChild(makeJumpChip('View Prep Notes', function () { setActiveTab('prep'); }));
    }
    if (activeMatch.cards.length > 0 && ui.activeTab !== 'drill') {
      els.searchBannerChips.appendChild(makeJumpChip('View ' + activeMatch.cards.length + ' Q&A', function () { setActiveTab('drill'); }));
    }

    // Quick jump chips for other companies with matches
    state.companies.forEach(function (c) {
      if (c.id === activeCompany.id) return;
      var m = searchCompany(c, q);
      if (m.total > 0) {
        els.searchBannerChips.appendChild(
          makeJumpChip(c.company + ' (' + m.total + ')', function () { selectCompany(c.id); })
        );
      }
    });
  }

  function makeJumpChip(label, onClick) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'search-chip';
    btn.textContent = label;
    btn.addEventListener('click', onClick);
    return btn;
  }

  function renderIntroStats(text) {
    var words = countWords(text);
    var secs = estimateSeconds(words, DEFAULT_WPM);
    els.introStats.textContent = words + ' words · ~' + formatDuration(secs) + ' at ' + DEFAULT_WPM + ' WPM';
    updateTeleprompterTarget(words);
  }

  function renderIntroParagraphs(container, text, applyHighlight) {
    var paragraphs = String(text || '')
      .replace(/\r\n/g, '\n')
      .split(/\n{2,}/)
      .map(function (p) { return p.trim(); })
      .filter(Boolean);

    if (paragraphs.length === 0) {
      container.innerHTML = '<p style="color:var(--text-muted)">No self-introduction script yet. Click Edit Script to write yours.</p>';
      return;
    }

    container.innerHTML = paragraphs
      .map(function (p) {
        return '<p>' + escapeHtml(p).replace(/\n/g, '<br>') + '</p>';
      })
      .join('');

    if (applyHighlight && ui.searchQuery.trim()) {
      highlightElement(container, ui.searchQuery);
    }
  }

  function renderIntroPanel(company) {
    renderIntroStats(company.intro);
    els.btnIntroEdit.textContent = ui.introEditing ? 'Done Editing' : 'Edit Script';
    els.introReadView.hidden = ui.introEditing;
    els.introEditView.hidden = !ui.introEditing;

    if (ui.introEditing) {
      if (els.introTextarea.value !== company.intro) {
        els.introTextarea.value = company.intro;
      }
    } else {
      renderIntroParagraphs(els.introReadView, company.intro, true);
    }
  }

  function renderPrepPanel(company) {
    var q = ui.searchQuery.trim();
    var matchInfo = q ? searchCompany(company, q) : null;
    els.prepCardsGrid.innerHTML = '';

    PREP_SECTIONS.forEach(function (spec) {
      var isEditing = Boolean(ui.editingSections[spec.key]);
      var content = company.sections[spec.key] || '';
      var isFilteredOut = Boolean(q && matchInfo && !matchInfo.sections[spec.key]);

      var card = document.createElement('article');
      card.className = 'card prep-card' + (isFilteredOut ? ' is-filtered-out' : '');

      var head = document.createElement('div');
      head.className = 'card-head';
      head.innerHTML =
        '<div>' +
          '<h2 class="card-title">' + escapeHtml(spec.title) + '</h2>' +
          '<p class="card-subtitle">' + escapeHtml(spec.subtitle) + '</p>' +
        '</div>';

      var editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn-subtle';
      editBtn.textContent = isEditing ? 'Done' : 'Edit';
      editBtn.addEventListener('click', function () {
        ui.editingSections[spec.key] = !isEditing;
        renderPrepPanel(company);
        if (!isEditing) {
          var ta = els.prepCardsGrid.querySelector('textarea[data-section="' + spec.key + '"]');
          if (ta) ta.focus();
        }
      });
      head.appendChild(editBtn);

      var body = document.createElement('div');
      body.className = 'prep-card-body';

      if (isEditing) {
        var ta = document.createElement('textarea');
        ta.className = 'editor-textarea';
        ta.rows = 7;
        ta.value = content;
        ta.dataset.section = spec.key;
        ta.setAttribute('aria-label', 'Edit ' + spec.title);
        ta.placeholder = '- Use bullet points, **bold**, `code`, or - [ ] checklist items…';
        ta.addEventListener('input', function () {
          company.sections[spec.key] = ta.value;
          saveState();
        });
        body.appendChild(ta);

        var hint = document.createElement('p');
        hint.className = 'editor-hint';
        hint.textContent = 'Markdown supported: - bullets, **bold**, `code`, - [ ] checklists · Auto-saved';
        body.appendChild(hint);
      } else {
        var view = document.createElement('div');
        view.className = 'md-content';
        view.innerHTML = renderMarkdown(content, spec.key);
        if (q) highlightElement(view, q);
        body.appendChild(view);
      }

      card.appendChild(head);
      card.appendChild(body);
      els.prepCardsGrid.appendChild(card);
    });
  }

  function renderChecklist(company) {
    var list = company.checklist || [];
    var doneCount = list.filter(function (item) { return item.done; }).length;
    els.checklistProgress.textContent = doneCount + ' / ' + list.length + ' done';
    els.checklistItems.innerHTML = '';

    list.forEach(function (item) {
      var li = document.createElement('li');
      li.className = 'checklist-row' + (item.done ? ' is-done' : '');

      var label = document.createElement('label');
      label.className = 'checklist-label';

      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = item.done;
      cb.addEventListener('change', function () {
        item.done = cb.checked;
        saveState();
        renderChecklist(company);
      });

      var span = document.createElement('span');
      span.className = 'checklist-text';
      span.textContent = item.text;
      if (ui.searchQuery.trim()) highlightElement(span, ui.searchQuery);

      label.appendChild(cb);
      label.appendChild(span);

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'checklist-del';
      del.setAttribute('aria-label', 'Remove checklist item');
      del.innerHTML = '&times;';
      del.addEventListener('click', function () {
        company.checklist = company.checklist.filter(function (c) { return c.id !== item.id; });
        saveState();
        renderChecklist(company);
      });

      li.appendChild(label);
      li.appendChild(del);
      els.checklistItems.appendChild(li);
    });
  }

  function getVisibleCards(company) {
    var q = ui.searchQuery.trim();
    if (!q) return company.flashcards || [];
    return searchCompany(company, q).cards;
  }

  function renderDrillPanel(company) {
    var allCards = company.flashcards || [];
    var cards = getVisibleCards(company);
    var masteredCount = allCards.filter(function (c) { return c.mastered; }).length;

    els.tabDrillCount.textContent = String(allCards.length);
    els.drillProgress.textContent = masteredCount + ' / ' + allCards.length + ' mastered';

    els.btnModeFlip.classList.toggle('is-active', ui.drillMode === 'flip');
    els.btnModeFlip.setAttribute('aria-pressed', String(ui.drillMode === 'flip'));
    els.btnModeList.classList.toggle('is-active', ui.drillMode === 'list');
    els.btnModeList.setAttribute('aria-pressed', String(ui.drillMode === 'list'));

    if (cards.length === 0) {
      els.drillFlipView.hidden = true;
      els.drillListView.hidden = true;
      els.drillEmpty.hidden = false;
      els.drillEmptyText.textContent = ui.searchQuery.trim()
        ? 'No Q&A cards match "' + ui.searchQuery.trim() + '".'
        : 'No Q&A flashcards yet. Add one or click "Sync from Prep".';
      return;
    }

    els.drillEmpty.hidden = true;

    if (ui.flipIndex >= cards.length) ui.flipIndex = 0;
    if (ui.flipIndex < 0) ui.flipIndex = cards.length - 1;

    if (ui.drillMode === 'flip') {
      els.drillFlipView.hidden = false;
      els.drillListView.hidden = true;
      renderFlipCard(cards[ui.flipIndex], cards.length);
    } else {
      els.drillFlipView.hidden = true;
      els.drillListView.hidden = false;
      renderCollapsibleList(company, cards);
    }
  }

  function renderFlipCard(card, total) {
    els.flipCounter.textContent = 'Card ' + (ui.flipIndex + 1) + ' of ' + total;
    els.flashcard.classList.toggle('is-flipped', ui.isFlipped);
    els.flashcard.setAttribute('aria-pressed', String(ui.isFlipped));

    els.flipQuestion.textContent = card.question;
    els.flipAnswer.innerHTML = renderMarkdown(card.answer, null);

    if (ui.searchQuery.trim()) {
      highlightElement(els.flipQuestion, ui.searchQuery);
      highlightElement(els.flipAnswer, ui.searchQuery);
    }

    els.flipMasteredBadge.hidden = !card.mastered;
    els.flipMasteredBadgeBack.hidden = !card.mastered;
    els.btnFlipMastered.classList.toggle('is-mastered', card.mastered);
    els.btnFlipMastered.textContent = card.mastered ? 'Got It ✓ (Undo)' : 'Mark Got It ✓';
  }

  function renderCollapsibleList(company, cards) {
    els.drillListView.innerHTML = '';
    var q = ui.searchQuery.trim();

    cards.forEach(function (card) {
      var details = document.createElement('details');
      details.className = 'qa-item';
      if (q) details.open = true;

      var summary = document.createElement('summary');
      summary.className = 'qa-summary';

      var left = document.createElement('span');
      left.className = 'qa-summary-left';
      left.innerHTML =
        '<svg class="qa-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>' +
        '<span>' + escapeHtml(card.question) + '</span>';

      summary.appendChild(left);

      if (card.mastered) {
        var pill = document.createElement('span');
        pill.className = 'mastered-pill';
        pill.textContent = 'Got it ✓';
        summary.appendChild(pill);
      }

      var body = document.createElement('div');
      body.className = 'qa-body';

      var answerDiv = document.createElement('div');
      answerDiv.className = 'md-content';
      answerDiv.innerHTML = renderMarkdown(card.answer, null);

      var actions = document.createElement('div');
      actions.className = 'qa-body-actions';

      var btnMaster = document.createElement('button');
      btnMaster.type = 'button';
      btnMaster.className = 'btn-subtle';
      btnMaster.textContent = card.mastered ? 'Unmark Got It' : 'Mark Got It ✓';
      btnMaster.addEventListener('click', function () {
        card.mastered = !card.mastered;
        saveState();
        renderDrillPanel(company);
      });

      var btnEdit = document.createElement('button');
      btnEdit.type = 'button';
      btnEdit.className = 'btn-subtle';
      btnEdit.textContent = 'Edit';
      btnEdit.addEventListener('click', function () {
        openCardModal(card);
      });

      var btnDel = document.createElement('button');
      btnDel.type = 'button';
      btnDel.className = 'btn-subtle btn-danger-hover';
      btnDel.textContent = 'Delete';
      btnDel.addEventListener('click', function () {
        deleteCard(card.id);
      });

      actions.appendChild(btnMaster);
      actions.appendChild(btnEdit);
      actions.appendChild(btnDel);

      body.appendChild(answerDiv);
      body.appendChild(actions);

      details.appendChild(summary);
      details.appendChild(body);

      if (q) highlightElement(details, q);
      els.drillListView.appendChild(details);
    });
  }

  /* ========================================================================
     Actions & Interactive Flows
     ======================================================================== */

  function selectCompany(companyId) {
    if (state.activeCompanyId === companyId) return;
    state.activeCompanyId = companyId;
    ui.introEditing = false;
    ui.editingSections = Object.create(null);
    ui.flipIndex = 0;
    ui.isFlipped = false;
    saveState();
    renderAll();
  }

  function setActiveTab(tabName) {
    ui.activeTab = tabName;
    renderAll();
  }

  function toggleTheme() {
    var current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    var next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (e) {}
    renderThemeButton();
  }

  function openMobileSidebar() {
    els.sidebar.classList.add('is-open');
    els.sidebarBackdrop.hidden = false;
    els.btnSidebarToggle.setAttribute('aria-expanded', 'true');
  }

  function closeMobileSidebar() {
    els.sidebar.classList.remove('is-open');
    els.sidebarBackdrop.hidden = true;
    els.btnSidebarToggle.setAttribute('aria-expanded', 'false');
  }

  function showToast(message, isError) {
    clearTimeout(ui.toastTimer);
    els.toast.textContent = message;
    els.toast.classList.toggle('is-error', Boolean(isError));
    els.toast.hidden = false;
    ui.toastTimer = setTimeout(function () {
      els.toast.hidden = true;
    }, 3200);
  }

  /* Stopwatch (shared between Intro card and Teleprompter) */
  function renderStopwatch() {
    var formatted = formatClock(ui.stopwatchSeconds);
    els.stopwatchDisplay.textContent = formatted;
    els.tpTimer.textContent = formatted;
    var label = ui.stopwatchTimer ? 'Pause' : 'Start';
    els.btnStopwatchToggle.textContent = label;
    els.tpTimerToggle.textContent = label;
  }

  function toggleStopwatch() {
    if (ui.stopwatchTimer) {
      clearInterval(ui.stopwatchTimer);
      ui.stopwatchTimer = null;
    } else {
      ui.stopwatchTimer = setInterval(function () {
        ui.stopwatchSeconds++;
        renderStopwatch();
      }, 1000);
    }
    renderStopwatch();
  }

  function resetStopwatch() {
    if (ui.stopwatchTimer) {
      clearInterval(ui.stopwatchTimer);
      ui.stopwatchTimer = null;
    }
    ui.stopwatchSeconds = 0;
    renderStopwatch();
  }

  /* Teleprompter Mode */
  function applyTeleprompterFont(size) {
    var clamped = Math.max(18, Math.min(46, size));
    ui.tpFontSize = clamped;
    els.tpScript.style.fontSize = clamped + 'px';
    els.tpFontSlider.value = String(clamped);
    els.tpFontLabel.textContent = clamped + 'px';
    try {
      localStorage.setItem(TP_FONT_KEY, String(clamped));
    } catch (e) {}
  }

  function updateTeleprompterTarget(words) {
    var wpm = parseInt(els.tpWpm.value, 10) || DEFAULT_WPM;
    var secs = estimateSeconds(words, wpm);
    els.tpTarget.textContent = '/ ~' + formatDuration(secs);
  }

  function openTeleprompter() {
    var company = getActiveCompany();
    els.tpTitle.textContent = company.company + ' — ' + company.role;
    renderIntroParagraphs(els.tpScript, company.intro, false);
    applyTeleprompterFont(ui.tpFontSize);
    updateTeleprompterTarget(countWords(company.intro));
    els.tpViewport.scrollTop = 0;
    els.teleprompter.hidden = false;
    document.body.style.overflow = 'hidden';
    els.tpClose.focus();
  }

  function closeTeleprompter() {
    stopAutoScroll();
    els.teleprompter.hidden = true;
    document.body.style.overflow = '';
  }

  function startAutoScroll() {
    if (ui.tpScrolling) return;
    ui.tpScrolling = true;
    ui.tpLastFrame = performance.now();
    ui.tpScrollAccum = 0;
    els.tpScrollToggle.textContent = 'Pause Scroll';

    function step(now) {
      if (!ui.tpScrolling) return;
      var dt = Math.min(0.1, (now - ui.tpLastFrame) / 1000);
      ui.tpLastFrame = now;

      var maxScroll = els.tpViewport.scrollHeight - els.tpViewport.clientHeight;
      if (maxScroll <= 0 || els.tpViewport.scrollTop >= maxScroll - 1) {
        stopAutoScroll();
        return;
      }

      var words = countWords(getActiveCompany().intro);
      var wpm = parseInt(els.tpWpm.value, 10) || DEFAULT_WPM;
      var duration = Math.max(8, estimateSeconds(words, wpm));
      var pxPerSec = Math.max(12, maxScroll / duration);

      // Accumulate sub-pixel movement so slow scroll speeds advance smoothly.
      ui.tpScrollAccum += pxPerSec * dt;
      if (ui.tpScrollAccum >= 1) {
        var whole = Math.floor(ui.tpScrollAccum);
        els.tpViewport.scrollTop += whole;
        ui.tpScrollAccum -= whole;
      }

      ui.tpScrollRaf = requestAnimationFrame(step);
    }

    ui.tpScrollRaf = requestAnimationFrame(step);
  }

  function stopAutoScroll() {
    ui.tpScrolling = false;
    if (ui.tpScrollRaf) {
      cancelAnimationFrame(ui.tpScrollRaf);
      ui.tpScrollRaf = null;
    }
    els.tpScrollToggle.textContent = 'Auto-Scroll';
  }

  /* Company Modal */
  function openCompanyModal(mode) {
    ui.companyModalMode = mode;
    if (mode === 'edit') {
      var c = getActiveCompany();
      els.dialogCompanyTitle.textContent = 'Edit Role / Company';
      els.inputCompanyName.value = c.company;
      els.inputCompanyRole.value = c.role;
    } else {
      els.dialogCompanyTitle.textContent = 'Add Role / Company';
      els.inputCompanyName.value = '';
      els.inputCompanyRole.value = '';
    }
    els.dialogCompany.showModal();
    els.inputCompanyName.focus();
  }

  function handleCompanyFormSubmit(e) {
    e.preventDefault();
    var companyName = els.inputCompanyName.value.trim();
    var roleName = els.inputCompanyRole.value.trim();
    if (!companyName || !roleName) return;

    if (ui.companyModalMode === 'edit') {
      var active = getActiveCompany();
      active.company = companyName;
      active.role = roleName;
      saveState();
      els.dialogCompany.close();
      renderAll();
      showToast('Updated role details.');
      return;
    }

    var newCompany = {
      id: uid('co'),
      company: companyName,
      role: roleName,
      intro: getActiveCompany().intro, // Carry forward personal intro as a convenient starting draft.
      sections: {
        roleOverview: '- Add key responsibilities and deliverables for ' + roleName + '.',
        domainContext: '- Summarize what ' + companyName + ' builds, its customers, and core data/systems.',
        whyCompany: '- Note what excites you about ' + companyName + ' and how this role fits your goals.',
        customNotes: '### Technical Prep\n- [ ] Review role-specific tools and case studies\n\n### Questions to Ask\n- What does success look like in the first 90 days?'
      },
      checklist: [
        { id: uid('chk'), text: 'Tailor self-introduction to ' + companyName, done: false },
        { id: uid('chk'), text: 'Research recent company news & products', done: false },
        { id: uid('chk'), text: 'Review Q&A flashcards before the call', done: false }
      ],
      flashcards: []
    };
    syncPrepFlashcards(newCompany);

    state.companies.push(newCompany);
    state.activeCompanyId = newCompany.id;
    ui.introEditing = false;
    ui.editingSections = Object.create(null);
    ui.flipIndex = 0;
    ui.isFlipped = false;
    saveState();
    els.dialogCompany.close();
    closeMobileSidebar();
    renderAll();
    showToast('Added ' + companyName + '.');
  }

  function handleDeleteCompany() {
    if (state.companies.length <= 1) return;
    var active = getActiveCompany();
    if (!window.confirm('Delete "' + active.company + ' — ' + active.role + '" and its notes?')) return;

    state.companies = state.companies.filter(function (c) { return c.id !== active.id; });
    state.activeCompanyId = state.companies[0].id;
    ui.flipIndex = 0;
    ui.isFlipped = false;
    saveState();
    renderAll();
    showToast('Deleted ' + active.company + '.');
  }

  /* Flashcard Modal & Actions */
  function openCardModal(card) {
    if (card) {
      ui.editingCardId = card.id;
      els.dialogCardTitle.textContent = 'Edit Q&A Flashcard';
      els.inputCardQuestion.value = card.question;
      els.inputCardAnswer.value = card.answer;
    } else {
      ui.editingCardId = null;
      els.dialogCardTitle.textContent = 'Add Q&A Flashcard';
      els.inputCardQuestion.value = '';
      els.inputCardAnswer.value = '';
    }
    els.dialogCard.showModal();
    els.inputCardQuestion.focus();
  }

  function handleCardFormSubmit(e) {
    e.preventDefault();
    var question = els.inputCardQuestion.value.trim();
    var answer = els.inputCardAnswer.value.trim();
    if (!question || !answer) return;

    var company = getActiveCompany();
    if (ui.editingCardId) {
      var target = company.flashcards.find(function (c) { return c.id === ui.editingCardId; });
      if (target) {
        target.question = question;
        target.answer = answer;
        // Detach sourceKey once user customizes the card so Sync from Prep won't overwrite manual edits.
        target.sourceKey = null;
      }
      showToast('Updated Q&A card.');
    } else {
      company.flashcards.push({
        id: uid('fc'),
        sourceKey: null,
        question: question,
        answer: answer,
        mastered: false
      });
      ui.flipIndex = getVisibleCards(company).length - 1;
      ui.isFlipped = false;
      showToast('Added Q&A card.');
    }

    saveState();
    els.dialogCard.close();
    renderDrillPanel(company);
  }

  function deleteCard(cardId) {
    var company = getActiveCompany();
    if (!window.confirm('Delete this Q&A card?')) return;
    company.flashcards = company.flashcards.filter(function (c) { return c.id !== cardId; });
    ui.isFlipped = false;
    saveState();
    renderDrillPanel(company);
    showToast('Deleted Q&A card.');
  }

  function flipCurrentCard() {
    ui.isFlipped = !ui.isFlipped;
    els.flashcard.classList.toggle('is-flipped', ui.isFlipped);
    els.flashcard.setAttribute('aria-pressed', String(ui.isFlipped));
  }

  function stepCard(delta) {
    var cards = getVisibleCards(getActiveCompany());
    if (!cards.length) return;
    ui.flipIndex = (ui.flipIndex + delta + cards.length) % cards.length;
    ui.isFlipped = false;
    renderDrillPanel(getActiveCompany());
  }

  /* Export / Import / Reset / Cloud Sync Modal */
  function openSyncModal() {
    els.inputSyncRepo.value = syncCfg.repo || DEFAULT_SYNC.repo;
    els.inputSyncBranch.value = syncCfg.branch || DEFAULT_SYNC.branch;
    els.inputSyncPath.value = syncCfg.path || DEFAULT_SYNC.path;
    els.inputSyncToken.value = syncCfg.token || '';
    els.inputSyncToken.type = 'password';
    els.btnTokenToggle.textContent = 'Show';
    var connected = isCloudConfigured();
    els.btnSyncDisconnect.hidden = !connected;
    els.btnSyncNow.hidden = !connected;
    els.dialogSync.showModal();
    if (!connected) els.inputSyncToken.focus();
  }

  function handleSyncFormSubmit(e) {
    e.preventDefault();
    var repo = els.inputSyncRepo.value.trim();
    var branch = els.inputSyncBranch.value.trim() || 'main';
    var path = els.inputSyncPath.value.trim() || 'docs/data.json';
    var token = els.inputSyncToken.value.trim();

    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) {
      showToast('Repository must be in owner/repo format.', true);
      return;
    }
    if (!token) {
      showToast('Please enter a GitHub Personal Access Token.', true);
      return;
    }

    syncRuntime.sha = null;
    saveSyncConfig({ repo: repo, branch: branch, path: path, token: token });
    els.dialogSync.close();
    closeMobileSidebar();
    pullFromCloud(true);
  }

  function handleSyncDisconnect() {
    clearTimeout(syncRuntime.debounceTimer);
    syncRuntime.sha = null;
    saveSyncConfig({
      repo: syncCfg.repo || DEFAULT_SYNC.repo,
      branch: syncCfg.branch || DEFAULT_SYNC.branch,
      path: syncCfg.path || DEFAULT_SYNC.path,
      token: ''
    });
    setSyncBadge('', 'Cloud Sync: Local DB');
    els.dialogSync.close();
    showToast('Disconnected cloud sync (local DB kept).');
  }

  function handleExportJson() {
    var payload = {
      version: 1,
      updatedAt: state.updatedAt || Date.now(),
      exportedAt: new Date().toISOString(),
      activeCompanyId: state.activeCompanyId,
      companies: state.companies
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'prepdeck-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showToast('Exported JSON backup.');
  }

  function handleImportFile(e) {
    var file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;

    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ''));
        var result = validateImportedData(parsed);
        if (!result.ok) {
          showToast(result.error, true);
          return;
        }
        state = result.data;
        ui.introEditing = false;
        ui.editingSections = Object.create(null);
        ui.flipIndex = 0;
        ui.isFlipped = false;
        saveState();
        renderAll();
        showToast('Imported ' + state.companies.length + ' role(s) successfully.');
      } catch (err) {
        showToast('Could not import file: invalid JSON syntax.', true);
      }
    };
    reader.onerror = function () {
      showToast('Failed to read selected file.', true);
    };
    reader.readAsText(file);
  }

  function handleResetDefault() {
    if (!window.confirm('Reset all companies, notes, flashcards, and checklists back to the default Chip Mong Bank data?')) {
      return;
    }
    state = createDefaultState();
    ui.searchQuery = '';
    els.globalSearch.value = '';
    ui.introEditing = false;
    ui.editingSections = Object.create(null);
    ui.flipIndex = 0;
    ui.isFlipped = false;
    resetStopwatch();
    saveState();
    renderAll();
    showToast('Reset to default interview prep data.');
  }

  /* ========================================================================
     Event Binding
     ======================================================================== */

  function bindEvents() {
    // Mobile navigation drawer
    els.btnSidebarToggle.addEventListener('click', openMobileSidebar);
    els.btnSidebarClose.addEventListener('click', closeMobileSidebar);
    els.sidebarBackdrop.addEventListener('click', closeMobileSidebar);

    // Theme
    els.btnTheme.addEventListener('click', toggleTheme);
    els.btnThemeMobile.addEventListener('click', toggleTheme);

    // Quick search
    els.globalSearch.addEventListener('input', function () {
      ui.searchQuery = els.globalSearch.value;
      ui.flipIndex = 0;
      ui.isFlipped = false;
      renderAll();
    });

    els.btnClearSearch.addEventListener('click', function () {
      ui.searchQuery = '';
      els.globalSearch.value = '';
      els.globalSearch.focus();
      renderAll();
    });

    // Tabs
    els.tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        setActiveTab(tab.dataset.tab);
      });
    });

    // Companies CRUD
    els.btnAddCompany.addEventListener('click', function () { openCompanyModal('add'); });
    els.btnEditCompany.addEventListener('click', function () { openCompanyModal('edit'); });
    els.btnDeleteCompany.addEventListener('click', handleDeleteCompany);
    els.formCompany.addEventListener('submit', handleCompanyFormSubmit);

    // Cloud Sync
    els.btnSync.addEventListener('click', openSyncModal);
    els.formSync.addEventListener('submit', handleSyncFormSubmit);
    els.btnSyncDisconnect.addEventListener('click', handleSyncDisconnect);
    els.btnTokenToggle.addEventListener('click', function () {
      var show = els.inputSyncToken.type === 'password';
      els.inputSyncToken.type = show ? 'text' : 'password';
      els.btnTokenToggle.textContent = show ? 'Hide' : 'Show';
    });
    els.btnTokenPaste.addEventListener('click', function () {
      if (!navigator.clipboard || !navigator.clipboard.readText) {
        els.inputSyncToken.focus();
        els.inputSyncToken.select();
        showToast('Press Ctrl+V (or Cmd+V) to paste your token.');
        return;
      }
      navigator.clipboard.readText()
        .then(function (text) {
          if (!text || !text.trim()) {
            showToast('Clipboard is empty.', true);
            return;
          }
          els.inputSyncToken.value = text.trim();
          showToast('Pasted token from clipboard.');
        })
        .catch(function () {
          els.inputSyncToken.focus();
          els.inputSyncToken.select();
          showToast('Browser blocked clipboard access — press Ctrl+V to paste.');
        });
    });
    els.btnSyncNow.addEventListener('click', function () {
      els.dialogSync.close();
      pullFromCloud(true);
    });

    // Export / Import / Reset
    els.btnExport.addEventListener('click', handleExportJson);
    els.btnImport.addEventListener('click', function () { els.fileImport.click(); });
    els.fileImport.addEventListener('change', handleImportFile);
    els.btnReset.addEventListener('click', handleResetDefault);

    // Intro editor & stopwatch
    els.btnIntroEdit.addEventListener('click', function () {
      ui.introEditing = !ui.introEditing;
      renderIntroPanel(getActiveCompany());
      if (ui.introEditing) els.introTextarea.focus();
    });

    els.introTextarea.addEventListener('input', function () {
      var company = getActiveCompany();
      company.intro = els.introTextarea.value;
      saveState();
      renderIntroStats(company.intro);
    });

    els.btnStopwatchToggle.addEventListener('click', toggleStopwatch);
    els.btnStopwatchReset.addEventListener('click', resetStopwatch);

    // Markdown inline checkboxes inside structured prep cards
    els.prepCardsGrid.addEventListener('change', function (e) {
      var target = e.target;
      if (!target || target.type !== 'checkbox' || !target.dataset.mdSection) return;
      var sectionKey = target.dataset.mdSection;
      var checkIdx = parseInt(target.dataset.mdCheck, 10);
      var company = getActiveCompany();
      company.sections[sectionKey] = toggleMarkdownCheckbox(company.sections[sectionKey], checkIdx);
      saveState();
      renderPrepPanel(company);
    });

    // Readiness Checklist add
    els.checklistForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = els.checklistInput.value.trim();
      if (!text) return;
      var company = getActiveCompany();
      company.checklist.push({ id: uid('chk'), text: text, done: false });
      els.checklistInput.value = '';
      saveState();
      renderChecklist(company);
    });

    // Teleprompter controls
    els.btnTeleprompter.addEventListener('click', openTeleprompter);
    els.tpClose.addEventListener('click', closeTeleprompter);
    els.tpFontDown.addEventListener('click', function () { applyTeleprompterFont(ui.tpFontSize - 2); });
    els.tpFontUp.addEventListener('click', function () { applyTeleprompterFont(ui.tpFontSize + 2); });
    els.tpFontSlider.addEventListener('input', function () {
      applyTeleprompterFont(parseInt(els.tpFontSlider.value, 10));
    });
    els.tpWpm.addEventListener('change', function () {
      updateTeleprompterTarget(countWords(getActiveCompany().intro));
    });
    els.tpScrollToggle.addEventListener('click', function () {
      if (ui.tpScrolling) stopAutoScroll();
      else startAutoScroll();
    });
    els.tpTimerToggle.addEventListener('click', toggleStopwatch);
    els.tpTimerReset.addEventListener('click', resetStopwatch);

    // Drill Mode controls
    els.btnModeFlip.addEventListener('click', function () {
      ui.drillMode = 'flip';
      renderDrillPanel(getActiveCompany());
    });
    els.btnModeList.addEventListener('click', function () {
      ui.drillMode = 'list';
      renderDrillPanel(getActiveCompany());
    });

    els.btnDrillShuffle.addEventListener('click', function () {
      var list = getActiveCompany().flashcards;
      for (var i = list.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = list[i];
        list[i] = list[j];
        list[j] = tmp;
      }
      ui.flipIndex = 0;
      ui.isFlipped = false;
      saveState();
      renderDrillPanel(getActiveCompany());
      showToast('Shuffled Q&A deck.');
    });

    els.btnDrillSync.addEventListener('click', function () {
      var company = getActiveCompany();
      var res = syncPrepFlashcards(company);
      saveState();
      renderDrillPanel(company);
      showToast('Synced from prep (' + res.added + ' added, ' + res.updated + ' updated).');
    });

    els.btnDrillReset.addEventListener('click', function () {
      var company = getActiveCompany();
      company.flashcards.forEach(function (c) { c.mastered = false; });
      saveState();
      renderDrillPanel(company);
      showToast('Reset mastery progress.');
    });

    els.btnAddCard.addEventListener('click', function () { openCardModal(null); });
    els.btnEmptyAdd.addEventListener('click', function () { openCardModal(null); });
    els.formCard.addEventListener('submit', handleCardFormSubmit);

    els.flashcard.addEventListener('click', flipCurrentCard);
    els.flashcard.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        flipCurrentCard();
      }
    });

    els.btnFlipPrev.addEventListener('click', function () { stepCard(-1); });
    els.btnFlipNext.addEventListener('click', function () { stepCard(1); });

    els.btnFlipMastered.addEventListener('click', function () {
      var company = getActiveCompany();
      var cards = getVisibleCards(company);
      var card = cards[ui.flipIndex];
      if (!card) return;
      card.mastered = !card.mastered;
      saveState();
      renderDrillPanel(company);
    });

    els.btnFlipEdit.addEventListener('click', function () {
      var card = getVisibleCards(getActiveCompany())[ui.flipIndex];
      if (card) openCardModal(card);
    });

    els.btnFlipDelete.addEventListener('click', function () {
      var card = getVisibleCards(getActiveCompany())[ui.flipIndex];
      if (card) deleteCard(card.id);
    });

    // Dialog close buttons & backdrop click
    Array.prototype.forEach.call(document.querySelectorAll('[data-close-dialog]'), function (btn) {
      btn.addEventListener('click', function () {
        var dlg = btn.closest('dialog');
        if (dlg) dlg.close();
      });
    });

    [els.dialogCompany, els.dialogCard, els.dialogSync].forEach(function (dlg) {
      dlg.addEventListener('click', function (e) {
        if (e.target === dlg) dlg.close();
      });
    });

    // Global keyboard shortcuts
    document.addEventListener('keydown', function (e) {
      if (!els.teleprompter.hidden) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeTeleprompter();
        }
        return;
      }

      if (els.dialogCompany.open || els.dialogCard.open || els.dialogSync.open) return;

      var tag = document.activeElement && document.activeElement.tagName;
      var inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === '/' && !inField) {
        e.preventDefault();
        els.globalSearch.focus();
        return;
      }

      if (e.key === 'Escape' && document.activeElement === els.globalSearch && ui.searchQuery) {
        ui.searchQuery = '';
        els.globalSearch.value = '';
        renderAll();
        return;
      }

      if (ui.activeTab === 'drill' && ui.drillMode === 'flip' && !inField) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepCard(1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepCard(-1);
        } else if (e.key === ' ' && document.activeElement !== els.flashcard && tag !== 'BUTTON') {
          e.preventDefault();
          flipCurrentCard();
        }
      }
    });
    // Auto-pull when returning to tab or coming back online
    window.addEventListener('online', function () {
      if (isCloudConfigured()) pullFromCloud(false);
    });

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && isCloudConfigured()) {
        if (Date.now() - syncRuntime.lastPullAt > 5000) pullFromCloud(false);
      }
    });
  }

  /* Init */
  bindEvents();
  renderStopwatch();
  renderAll();
  setSyncBadge('', isCloudConfigured() ? 'Cloud Sync: Syncing…' : 'Cloud Sync: Local DB');

  // Rehydrate from IndexedDB if newer than localStorage, then sync with GitHub / data.json
  idbReadState().then(function (idbData) {
    var idbValid = idbData ? validateImportedData(idbData) : null;
    if (idbValid && idbValid.ok && idbValid.data.updatedAt > (state.updatedAt || 0)) {
      state = idbValid.data;
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
      renderAll();
    } else {
      idbWriteState(state);
    }
    pullFromCloud(false);
  });
})();
