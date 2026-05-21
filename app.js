(function () {
  const SPLIT_LOOKBACK = 200;
  const SENTENCE_BREAK_RE = /[。！？!?]/;
  const LINE_BREAK_RE = /\n/;
  const CLAUSE_BREAK_RE = /[，、；：,;:]/;
  const WHITESPACE_BREAK_RE = /\s/;
  const TRAILING_PUNCTUATION_RE = /[，。、！？；：、,.;:!?）】》」』”’]/;
  const FONT_FACES = [
    "400 42px 'Noto Serif SC'",
    "700 42px 'Noto Serif SC'",
    "900 88px 'Noto Serif SC'",
  ];

  const demoContent = `做 AI 日报这件事，最开始我以为是个简单的"信息搬运"工程。

每天爬 RSS、用 LLM 总结、生成播客音频。逻辑很顺，做起来也不难。

但 30 天跑下来，我发现了几个完全反直觉的事——这些事你不亲自做一遍，光看别人写的方法论是 get 不到的。

==今天分享的这三点，是我用真金白银的时间换来的。==

---

## 规律一：信息源越多，质量越差

我一开始的逻辑是"覆盖越全越好"，订阅了 50+ 的 AI 相关 RSS。

结果是什么？**每天产出的内容越来越平庸。**

因为信号被噪音淹没了。50 个源里真正有信号的可能只有 5 个，剩下的都是转载、营销稿、AI 生成的水文。LLM 在做总结时无法区分质量，把所有内容平等对待，最后输出的就是"什么都讲一点，什么都没讲透"。

后来我砍到了 8 个高质量源，反而每天的内容质量大幅提升。

==少即是多，这句话在信息时代被低估了。==

---

## 规律二：podcast 的真正价值不是"听"

我做 podcast 的初衷是"早上吃早饭可以听"。

但用了 30 天后我发现，**自己听自己的 podcast 的次数其实不多**。真正每天用的是网页版的文字摘要。

那 podcast 还有用吗？有，但价值在别处——

它是**逼我每天处理信息的强制约束**。为了产出一期不能太烂的音频，我必须每天系统地读完所有内容、提炼观点、组织表达。这个过程本身就是最大的产出。

播客是副产品，**思考才是主产品。**

---

## 规律三：你的网站不重要，你这个人重要

最反直觉的一点。

我花了大量时间优化网站、做 SEO、设计交互。但真正带来用户的是什么？

是我在小红书发的一条普通笔记——讲我每天怎么用 AI 处理信息。**人们对"我这个人怎么思考"的兴趣，远大于对"我做了什么产品"的兴趣。**

这件事让我重新思考了产品和创作者的关系：

==产品是结果，人是入口。先有人，再有产品。==`;

  document.addEventListener("DOMContentLoaded", () => {
    const els = {
      title: document.getElementById("title"),
      subtitle: document.getElementById("subtitle"),
      author: document.getElementById("author"),
      outro: document.getElementById("outro"),
      content: document.getElementById("content"),
      charCount: document.getElementById("charCount"),
      pageCount: document.getElementById("pageCount"),
      preview: document.getElementById("preview"),
      status: document.getElementById("status"),
      generateBtn: document.getElementById("generateBtn"),
      downloadBtn: document.getElementById("downloadBtn"),
      demoBtn: document.getElementById("demoBtn"),
    };

    els.content.addEventListener("input", () => {
      els.charCount.textContent = `${els.content.value.length} 字`;
    });

    els.generateBtn.addEventListener("click", generate);
    els.downloadBtn.addEventListener("click", downloadAll);
    els.demoBtn.addEventListener("click", loadDemo);

    els.charCount.textContent = `${els.content.value.length} 字`;
    const measurement = createMeasurementCard();

    function parseContent(rawText, author) {
      const sections = splitSections(rawText);
      const pages = [];

      for (const section of sections) {
        const blocks = parseSectionBlocks(section);

        if (blocks.length === 0) {
          continue;
        }

        pages.push(...paginateSection(blocks, author));
      }

      return pages;
    }

    function splitSections(rawText) {
      const lines = rawText.split("\n");
      const sections = [];
      const currentSection = [];
      let inCodeBlock = false;

      for (const line of lines) {
        if (line.trim().startsWith("```")) {
          inCodeBlock = !inCodeBlock;
          currentSection.push(line);
          continue;
        }

        if (!inCodeBlock && /^---\s*$/.test(line)) {
          sections.push(currentSection.join("\n"));
          currentSection.length = 0;
          continue;
        }

        currentSection.push(line);
      }

      sections.push(currentSection.join("\n"));
      return sections;
    }

    function parseSectionBlocks(section) {
      const lines = section.split("\n");
      const blocks = [];
      let paragraphLines = [];
      let inCodeBlock = false;
      let codeLines = [];
      let codeLanguage = "";

      const flushParagraph = () => {
        const text = paragraphLines.join("\n").trim();
        paragraphLines = [];

        if (!text) {
          return;
        }

        blocks.push({
          type: text.startsWith("## ") ? "heading" : "paragraph",
          text,
        });
      };

      const flushCodeBlock = () => {
        blocks.push({
          type: "code",
          text: codeLines.join("\n"),
          language: codeLanguage,
        });
        codeLines = [];
        codeLanguage = "";
      };

      for (const line of lines) {
        const trimmedLine = line.trim();

        if (inCodeBlock) {
          if (trimmedLine.startsWith("```")) {
            flushCodeBlock();
            inCodeBlock = false;
          } else {
            codeLines.push(line);
          }
          continue;
        }

        if (trimmedLine.startsWith("```")) {
          flushParagraph();
          inCodeBlock = true;
          codeLanguage = trimmedLine.slice(3).trim();
          codeLines = [];
          continue;
        }

        if (trimmedLine === "") {
          flushParagraph();
          continue;
        }

        paragraphLines.push(line);
      }

      if (inCodeBlock) {
        flushCodeBlock();
      } else {
        flushParagraph();
      }

      return blocks;
    }

    function paginateSection(blocks, author) {
      const pages = [];
      let currentPage = [];

      const flushPage = () => {
        if (currentPage.length === 0) {
          return;
        }
        pages.push(currentPage);
        currentPage = [];
      };

      for (const block of blocks) {
        if (block.type === "heading") {
          flushPage();
          currentPage.push(block);
          continue;
        }

        if (block.type === "code") {
          let remainingLines = block.text.split("\n");

          while (remainingLines.length > 0) {
            const candidateBlock = {
              type: "code",
              language: block.language,
              text: remainingLines.join("\n"),
            };

            if (fitsInMeasurement([...currentPage, candidateBlock], author)) {
              currentPage.push(candidateBlock);
              break;
            }

            if (currentPage.length > 0 && fitsInMeasurement([candidateBlock], author)) {
              flushPage();
              continue;
            }

            const splitLineCount = findLargestFittingCodeSplitIndex(remainingLines, currentPage, author, block.language);
            if (splitLineCount === 0) {
              throw new Error("代码块过长，无法在单页中排下");
            }

            currentPage.push({
              type: "code",
              language: block.language,
              text: remainingLines.slice(0, splitLineCount).join("\n"),
            });
            remainingLines = remainingLines.slice(splitLineCount);
            flushPage();
          }

          continue;
        }

        let remainingText = block.text;

        while (remainingText.length > 0) {
          const candidateBlock = { type: "paragraph", text: remainingText };
          if (fitsInMeasurement([...currentPage, candidateBlock], author)) {
            currentPage.push(candidateBlock);
            break;
          }

          if (currentPage.length > 0 && fitsInMeasurement([{ type: "paragraph", text: remainingText }], author)) {
            flushPage();
            continue;
          }

          const splitIndex = findLargestFittingSplitIndex(remainingText, currentPage, author);

          if (splitIndex === 0) {
            if (currentPage.length > 0) {
              flushPage();
              continue;
            }

            const fallbackIndex = findLargestFittingSplitIndex(remainingText, [], author, true);
            if (fallbackIndex === 0) {
              throw new Error("单段内容过长，无法在单页中排下");
            }

            currentPage.push({
              type: "paragraph",
              text: remainingText.slice(0, fallbackIndex).trimEnd(),
            });
            remainingText = remainingText.slice(fallbackIndex).trimStart();
            flushPage();
            continue;
          }

          currentPage.push({
            type: "paragraph",
            text: remainingText.slice(0, splitIndex).trimEnd(),
          });
          remainingText = remainingText.slice(splitIndex).trimStart();
          flushPage();
        }
      }

      flushPage();
      return pages;
    }

    function findLargestFittingCodeSplitIndex(lines, currentPage, author, language) {
      let low = 1;
      let high = lines.length;
      let best = 0;

      while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        const candidatePage = [...currentPage, {
          type: "code",
          language,
          text: lines.slice(0, mid).join("\n"),
        }];

        if (fitsInMeasurement(candidatePage, author)) {
          best = mid;
          low = mid + 1;
        } else {
          high = mid - 1;
        }
      }

      return best;
    }

    function findLargestFittingSplitIndex(text, currentPage, author, forceBinarySearch = false) {
      let low = 1;
      let high = text.length;
      let best = 0;

      while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        const candidateText = text.slice(0, mid).trimEnd();

        if (!candidateText) {
          low = mid + 1;
          continue;
        }

        const candidatePage = [...currentPage, { type: "paragraph", text: candidateText }];
        if (fitsInMeasurement(candidatePage, author)) {
          best = mid;
          low = mid + 1;
        } else {
          high = mid - 1;
        }
      }

      if (best === 0) {
        return 0;
      }

      if (forceBinarySearch) {
        return best;
      }

      const preferredBreak = findPreferredBreakBefore(text, best);
      if (preferredBreak > 0) {
        const candidateText = text.slice(0, preferredBreak).trimEnd();
        if (candidateText && fitsInMeasurement([...currentPage, { type: "paragraph", text: candidateText }], author)) {
          return extendSplitForward(text, preferredBreak, currentPage, author);
        }
      }

      return extendSplitForward(text, best, currentPage, author);
    }

    function findPreferredBreakBefore(text, index) {
      const floor = Math.max(0, index - SPLIT_LOOKBACK);

      for (let cursor = index - 1; cursor >= floor; cursor -= 1) {
        if (SENTENCE_BREAK_RE.test(text[cursor])) {
          return cursor + 1;
        }
      }

      for (let cursor = index - 1; cursor >= floor; cursor -= 1) {
        if (LINE_BREAK_RE.test(text[cursor])) {
          return cursor + 1;
        }
      }

      for (let cursor = index - 1; cursor >= floor; cursor -= 1) {
        if (CLAUSE_BREAK_RE.test(text[cursor])) {
          return cursor + 1;
        }
      }

      for (let cursor = index - 1; cursor >= floor; cursor -= 1) {
        if (WHITESPACE_BREAK_RE.test(text[cursor])) {
          return cursor + 1;
        }
      }

      return 0;
    }

    function extendSplitForward(text, index, currentPage, author) {
      let splitIndex = index;

      while (splitIndex < text.length && TRAILING_PUNCTUATION_RE.test(text[splitIndex])) {
        const candidateText = text.slice(0, splitIndex + 1).trimEnd();
        if (!candidateText || !fitsInMeasurement([...currentPage, { type: "paragraph", text: candidateText }], author)) {
          break;
        }
        splitIndex += 1;
      }

      return splitIndex;
    }

    function renderBlock(block) {
      if (block.type === "heading") {
        return `<h3>${escapeAndFormat(block.text.slice(3))}</h3>`;
      }
      if (block.type === "code") {
        return `<pre class="code-block"><code>${escapeHTML(block.text)}</code></pre>`;
      }
      return `<p>${escapeAndFormat(block.text)}</p>`;
    }

    function escapeHTML(text) {
      return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    }

    function escapeAndFormat(text) {
      let out = escapeHTML(text);

      out = out.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
      out = out.replace(/==(.+?)==/g, '<span class="highlight">$1</span>');
      out = out.replace(/\n/g, "<br>");
      return out;
    }

    function buildCards() {
      const title = els.title.value.trim() || "请输入标题";
      const subtitle = els.subtitle.value.trim();
      const author = els.author.value.trim() || "作者：Yu";
      const outro = els.outro.value.trim();
      const content = els.content.value;
      const cards = [];

      cards.push({
        type: "cover",
        title,
        subtitle,
        author,
      });

      const pages = parseContent(content, author);
      pages.forEach((blocks, index) => {
        cards.push({
          type: "content",
          blocks,
          pageNum: index + 1,
          author,
        });
      });

      if (outro) {
        cards.push({
          type: "outro",
          text: outro,
          author,
        });
      }

      return cards;
    }

    function renderCardHTML(card, totalContentPages) {
      if (card.type === "cover") {
        return `
          <div class="card theme-default cover">
            <div class="cover-title">${escapeAndFormat(card.title)}</div>
            ${card.subtitle ? `<div class="cover-subtitle">${escapeAndFormat(card.subtitle)}</div>` : ""}
            <div class="cover-author">${escapeAndFormat(card.author)}</div>
          </div>
        `;
      }

      if (card.type === "outro") {
        const formatted = escapeAndFormat(card.text).replace(
          /关注我/,
          '<span class="outro-seal-inline">关注我</span>'
        );
        return `
          <div class="card theme-default outro">
            <div class="outro-text"><div class="outro-text-inner">${formatted}</div></div>
            <div class="outro-author">— ${escapeAndFormat(card.author)}</div>
          </div>
        `;
      }

      const blocksHTML = card.blocks.map(renderBlock).join("");
      return `
        <div class="card theme-default content">
          <div class="content-body">
            <div class="content-text">${blocksHTML}</div>
          </div>
          <div class="content-footer">
            <div class="footer-author">${escapeAndFormat(card.author)}</div>
            <!-- Exported page numbers intentionally count content cards only, not the cover. -->
            <div class="page-num">${card.pageNum} / ${totalContentPages}</div>
          </div>
        </div>
      `;
    }

    function prepareCardForExport(cardEl) {
      cardEl.classList.add("export-capture");

      cardEl.querySelectorAll(".highlight").forEach((highlightEl) => {
        const text = highlightEl.textContent;
        if (!text) {
          return;
        }

        highlightEl.classList.add("export-highlight");
        highlightEl.textContent = "";

        const fragment = document.createDocumentFragment();

        for (const char of Array.from(text)) {
          if (/\s/.test(char)) {
            fragment.appendChild(document.createTextNode(char));
            continue;
          }

          const token = document.createElement("span");
          token.className = "highlight-token";
          token.textContent = char;
          fragment.appendChild(token);
        }

        highlightEl.appendChild(fragment);
      });
    }

    async function generate() {
      await ensureFontsLoaded();
      const cards = buildCards();
      const totalContentPages = cards.filter((card) => card.type === "content").length;

      els.preview.innerHTML = "";
      els.pageCount.textContent = String(cards.length);

      cards.forEach((card, index) => {
        const wrapper = document.createElement("div");

        const info = document.createElement("div");
        info.className = "card-info";
        if (card.type === "cover") {
          info.textContent = `封面  ·  第 ${index + 1}/${cards.length} 张`;
        } else if (card.type === "outro") {
          info.textContent = `结尾  ·  第 ${index + 1}/${cards.length} 张`;
        } else {
          info.textContent = `内容 ${card.pageNum}/${totalContentPages}  ·  第 ${index + 1}/${cards.length} 张`;
        }
        wrapper.appendChild(info);

        const previewCard = document.createElement("div");
        previewCard.className = "preview-card";
        previewCard.innerHTML = renderCardHTML(card, totalContentPages);
        wrapper.appendChild(previewCard);

        els.preview.appendChild(wrapper);
      });

      showStatus(`生成 ${cards.length} 张图（1 封面 + ${totalContentPages} 内容）`, "success");
    }

    async function downloadAll() {
      showStatus("正在渲染图片，请稍候...", "");
      await ensureFontsLoaded();

      const cards = buildCards();
      const totalContentPages = cards.filter((card) => card.type === "content").length;
      const renderRoot = document.createElement("div");

      renderRoot.style.position = "fixed";
      renderRoot.style.left = "-99999px";
      renderRoot.style.top = "0";
      document.body.appendChild(renderRoot);

      const zip = new JSZip();

      try {
        for (let index = 0; index < cards.length; index += 1) {
          const card = cards[index];
          renderRoot.innerHTML = renderCardHTML(card, totalContentPages);
          const cardEl = renderRoot.querySelector(".card");
          prepareCardForExport(cardEl);

          const canvas = await html2canvas(cardEl, {
            width: 1080,
            height: 1440,
            scale: 1,
            useCORS: true,
            backgroundColor: "#ffffff",
          });

          const blob = await new Promise((resolve, reject) => {
            canvas.toBlob((value) => {
              if (value) {
                resolve(value);
                return;
              }
              reject(new Error("无法生成 PNG 文件"));
            }, "image/png");
          });

          const suffix = card.type === "cover" ? "_cover.png" : card.type === "outro" ? "_outro.png" : "_content.png";
          const filename = `${String(index + 1).padStart(2, "0")}${suffix}`;
          zip.file(filename, blob);
          showStatus(`正在渲染 ${index + 1}/${cards.length}...`, "");
        }

        const zipBlob = await zip.generateAsync({ type: "blob" });
        const url = URL.createObjectURL(zipBlob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "xhs-cards.zip";
        link.click();
        URL.revokeObjectURL(url);

        showStatus(`✓ 已下载 ${cards.length} 张图片（zip 包）`, "success");
      } catch (error) {
        console.error(error);
        showStatus(`渲染出错：${error.message}`, "error");
      } finally {
        document.body.removeChild(renderRoot);
      }
    }

    async function ensureFontsLoaded() {
      if (!document.fonts) {
        return;
      }

      await Promise.all(FONT_FACES.map((font) => document.fonts.load(font)));
      await document.fonts.ready;
    }

    function createMeasurementCard() {
      const root = document.createElement("div");
      root.style.position = "fixed";
      root.style.left = "-99999px";
      root.style.top = "0";
      root.style.visibility = "hidden";
      root.style.pointerEvents = "none";
      root.innerHTML = `
        <div class="card theme-default content">
          <div class="content-body">
            <div class="content-text"></div>
          </div>
          <div class="content-footer">
            <div class="footer-author"></div>
            <div class="page-num">88 / 88</div>
          </div>
        </div>
      `;
      document.body.appendChild(root);

      return {
        contentBody: root.querySelector(".content-body"),
        contentText: root.querySelector(".content-text"),
        footerAuthor: root.querySelector(".footer-author"),
      };
    }

    function fitsInMeasurement(blocks, author) {
      measurement.contentText.innerHTML = blocks.map(renderBlock).join("");
      measurement.footerAuthor.textContent = author;
      return measurement.contentBody.scrollHeight <= measurement.contentBody.clientHeight;
    }

    function showStatus(message, type) {
      els.status.textContent = message;
      els.status.className = `status show ${type || ""}`.trim();
      if (type === "success") {
        setTimeout(() => els.status.classList.remove("show"), 4000);
      }
    }

    async function loadDemo() {
      els.title.value = "我做了 30 天 AI 日报，发现的 3 个反直觉规律";
      els.subtitle.value = "从信息源到内容形态的真实复盘";
      els.author.value = "作者：Yu";
      els.content.value = demoContent;
      els.charCount.textContent = `${els.content.value.length} 字`;
      await generate();
    }
  });
}());
