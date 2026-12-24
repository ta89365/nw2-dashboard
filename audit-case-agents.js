(() => {
  const activeStatuses = new Set(["Open", "Waiting", "Final"]);
  const archivePending = new Set(["requested", "notified"]);
  const sessionUrl = /^https:\/\/claude\.ai\/code\/session_[A-Za-z0-9]+$/;
  // claude.ai/code/session_… 會開到 Claude Code；cowork/cse_… 會自己轉到同一個一般對話（Ben 12/21、12/22）。
  const chatURL = (url) => url.replace(/^https:\/\/claude\.ai\/code\/session_([A-Za-z0-9]+)$/, "https://claude.ai/cowork/cse_$1");
  const isActive = (thread) => thread.archive_state === "active" && activeStatuses.has(thread.status);
  const isArchived = (thread) => thread.archive_state === "archived" || thread.status === "Closed";

  function currentVersion(thread) {
    if (!isActive(thread) || !Array.isArray(thread.versions)) return null;
    const current = thread.versions.filter((version) => version?.status === "Current");
    if (current.length !== 1) return null;
    const [version] = current;
    return Number.isSafeInteger(version.version) && version.version > 0 &&
      typeof version.url === "string" && sessionUrl.test(version.url) ? version : null;
  }

  function select(threads) {
    const cases = new Map();
    for (const thread of threads) {
      if (thread?.area?.trim() !== "CASE" || !thread.case_id?.trim()) continue;
      const caseId = thread.case_id.trim();
      if (!cases.has(caseId)) cases.set(caseId, []);
      cases.get(caseId).push(thread);
    }
    return [...cases].sort(([a], [b]) => a.localeCompare(b, "zh-Hant", { numeric: true })).map(([caseId, lines]) => {
      const current = lines.map((line) => ({ line, version: currentVersion(line) })).filter(({ version }) => version);
      if (current.length === 1) {
        const [{ line, version }] = current;
        return { caseId, title: line.title, version };
      }
      let message = "尚無可用的現任連結";
      if (current.length > 1) message = "有多條現任案件線，請確認登記";
      else if (lines.every(isArchived)) message = "已封存";
      else if (!lines.some(isActive) && lines.some((line) => !isArchived(line) && archivePending.has(line.archive_state))) {
        message = "結案中";
      }
      return { caseId, message };
    });
  }

  function clear(section, message = "") {
    section.querySelector(".case-agent-list").replaceChildren();
    section.querySelector(".case-agent-status").textContent = message;
  }

  function render(section, threads) {
    const cases = select(threads);
    clear(section, cases.length === 0 ? "目前沒有登記的案件 agent"
      : cases.some(({ version }) => version) ? "" : "目前沒有可開啟的現任案件 agent");
    const list = section.querySelector(".case-agent-list");
    for (const { caseId, title, version, message } of cases) {
      const card = document.createElement("article");
      card.className = "card";
      const heading = document.createElement("h3");
      heading.textContent = caseId;
      card.append(heading);
      const detail = document.createElement("div");
      detail.className = "hint meta";
      detail.textContent = title || message || "";
      if (detail.textContent) card.append(detail);
      if (version) {
        const link = document.createElement("a");
        link.className = "nw2-target";
        link.textContent = `開啟現任案件 agent · V${version.version}`;
        link.setAttribute("aria-label", `${link.textContent}（${caseId}）`);
        link.href = chatURL(version.url);
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        card.append(link);
      }
      list.append(card);
    }
  }

  window.nw2CaseAgents = { clear, render, select };
})();
