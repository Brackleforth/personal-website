// Splash-screen rules overlay. Reads Bible_Commands_Rules.txt, so updating
// that one file updates the site. Format it understands:
//   Rule 12a)        -> small heading
//   plain lines      -> paragraphs
//   "  - item"       -> bullet list
//   "-----"          -> divider
(function () {
    const RULES_FILE = "Bible_Commands_Rules.txt";
    const link = document.getElementById("rulesLink");
    const dialog = document.getElementById("rulesDialog");
    const body = document.getElementById("rulesBody");
    let loaded = false;

    function add(parent, tag, text) {
        const el = document.createElement(tag);
        if (text !== undefined) el.textContent = text;
        parent.appendChild(el);
        return el;
    }

    function render(text) {
        body.innerHTML = "";
        let list = null;
        const lines = text.replace(/\r/g, "").split("\n");

        lines.forEach((raw, i) => {
            const line = raw.trim();
            if (!line) { list = null; return; }
            // Skip the file's own title line; the overlay has its own heading
            if (i === 0 && /RULES/.test(line) && line === line.toUpperCase()) return;

            if (/^-{3,}$/.test(line)) { list = null; add(body, "hr"); return; }

            const heading = /^Rule\s+([0-9]+[a-z]?)\)\s*(.*)$/i.exec(line);
            if (heading) {
                list = null;
                add(body, "h3", "Rule " + heading[1]);
                if (heading[2]) add(body, "p", heading[2]);
                return;
            }

            if (/^-\s+/.test(line)) {
                if (!list) list = add(body, "ul");
                add(list, "li", line.replace(/^-\s+/, ""));
                return;
            }

            list = null;
            add(body, "p", line);
        });
    }

    async function load() {
        if (loaded) return;
        try {
            const response = await fetch(RULES_FILE, { cache: "no-cache" });
            if (!response.ok) throw new Error(response.status);
            render(await response.text());
            loaded = true;
        } catch (err) {
            body.textContent = "Couldn't load the rules right now.";
        }
    }

    link.addEventListener("click", () => {
        dialog.showModal();
        body.scrollTop = 0;
        load();
    });

    document.getElementById("rulesClose").addEventListener("click", () => dialog.close());

    // Click outside the box (on the dimmed background) to close
    dialog.addEventListener("click", (e) => {
        if (e.target === dialog) dialog.close();
    });
})();
