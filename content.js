// Known coding platform domains typically linked in DSA sheets
const PROBLEM_DOMAINS = [
  "leetcode.com",
  "geeksforgeeks.org",
  "codeforces.com",
  "codingninjas.com",
  "naukri.com",
  "interviewbit.com",
  "cses.fi",
  "spoj.com",
  "hackerrank.com",
  "atcoder.jp"
];

let scrapedElements = [];

function isProblemLink(href) {
  if (!href) return false;
  return PROBLEM_DOMAINS.some((domain) => href.includes(domain));
}

function findRowContainer(linkEl) {
  // Walk up to find the table row or card container for this question
  return (
    linkEl.closest("tr") ||
    linkEl.closest('[role="row"]') ||
    linkEl.closest("li") ||
    linkEl.parentElement?.parentElement ||
    linkEl.parentElement
  );
}

function detectSolved(rowEl) {
  if (!rowEl) return false;
  const checkbox = rowEl.querySelector('input[type="checkbox"]');
  if (checkbox) return checkbox.checked;

  const ariaCheckbox = rowEl.querySelector('[role="checkbox"]');
  if (ariaCheckbox) return ariaCheckbox.getAttribute("aria-checked") === "true";

  // Fallback for custom toggle buttons/icons
  const solvedIndicator = rowEl.querySelector('[data-state="checked"], .line-through');
  return Boolean(solvedIndicator);
}

function detectDifficulty(rowEl) {
  if (!rowEl) return "Unknown";
  const text = rowEl.innerText || "";
  if (/\bhard\b/i.test(text)) return "Hard";
  if (/\bmedium\b/i.test(text)) return "Medium";
  if (/\beasy\b/i.test(text)) return "Easy";
  return "Unknown";
}

function extractTitle(linkEl, rowEl) {
  const linkText = linkEl.innerText.trim();
  // If the link is just an icon (e.g., LeetCode logo), pull title from the row
  if (linkText.length > 2 && !/^solve|link|problem$/i.test(linkText)) {
    return linkText;
  }
  if (rowEl) {
    const heading = rowEl.querySelector("h1, h2, h3, h4, p, span, td");
    if (heading && heading.innerText.trim().length > 2) {
      return heading.innerText.trim();
    }
  }
  return linkEl.href;
}

function detectTopic(rowEl) {
  if (!rowEl) return "General";
  // Walk up to the enclosing module/accordion container
  const section =
    rowEl.closest("section") ||
    rowEl.closest('[data-state="open"]') ||
    rowEl.closest("details") ||
    rowEl.closest("table")?.parentElement;

  if (section) {
    const heading = section.querySelector("h1, h2, h3, h4, summary, [role='heading']");
    if (heading && heading.innerText.trim()) {
      return heading.innerText.trim().split("\n")[0];
    }
  }
  return "General";
}

function scrapeQuestions() {
  const links = Array.from(document.querySelectorAll("a[href]")).filter((a) =>
    isProblemLink(a.href)
  );

  const seenUrls = new Set();
  const questions = [];
  scrapedElements = [];

  links.forEach((link) => {
    if (seenUrls.has(link.href)) return;
    seenUrls.add(link.href);

    const row = findRowContainer(link);
    const id = questions.length;

    scrapedElements.push(row || link);
    questions.push({
      id,
      title: extractTitle(link, row),
      url: link.href,
      difficulty: detectDifficulty(row),
      solved: detectSolved(row)
    });
  });

  return questions;
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === "GET_QUESTIONS") {
    const questions = scrapeQuestions();
    sendResponse({ questions });
  }

  if (request.type === "HIGHLIGHT_QUESTION") {
    const el = scrapedElements[request.id];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      const prevOutline = el.style.outline;
      const prevTransition = el.style.transition;

      el.style.transition = "outline 0.2s ease";
      el.style.outline = "3px solid #6366f1";
      setTimeout(() => {
        el.style.outline = prevOutline;
        el.style.transition = prevTransition;
      }, 2500);
    }
    sendResponse({ ok: true });
  }
});