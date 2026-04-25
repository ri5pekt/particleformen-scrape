jQuery(document).ready(function ($) {
    // Ensure the search field exists
    if (!$(".search-field input").length) {
        return;
    }

    // Store original HTML for each element
    $(".accordion__top, .accordion__bottom").each(function () {
        $(this).data("original-html", $(this).html());
    });

    function clearHighlights() {
        $(".accordion__top, .accordion__bottom").each(function () {
            $(this).html($(this).data("original-html"));
        });
    }

    function highlightWordsInNode(node, regex) {
        if (node.nodeType === Node.TEXT_NODE) {
            const text = node.nodeValue;
            // Avoid highlight if text seems to contain HTML-like segments
            if (text.indexOf("<") !== -1 || text.indexOf(">") !== -1) {
                return [node];
            }

            const newHtml = text.replace(regex, '<span class="highlight">$1</span>');
            if (newHtml !== text) {
                const wrapper = document.createElement("span");
                wrapper.innerHTML = newHtml;
                return Array.from(wrapper.childNodes);
            }
            return [node];
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            const newChildren = [];
            const childNodes = Array.from(node.childNodes);
            for (let child of childNodes) {
                const highlightedChildren = highlightWordsInNode(child, regex);
                highlightedChildren.forEach((hc) => newChildren.push(hc));
            }
            while (node.firstChild) {
                node.removeChild(node.firstChild);
            }
            newChildren.forEach((ch) => node.appendChild(ch));
            return [node];
        }
        return [node];
    }

    function highlightText(element, words) {
        const originalHtml = element.data("original-html");
        const tempDiv = document.createElement("div");
        tempDiv.innerHTML = originalHtml;

        const escapedWords = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
        // Removed \b boundaries to allow partial matches
        const pattern = "(" + escapedWords.join("|") + ")";
        const regex = new RegExp(pattern, "gi");

        highlightWordsInNode(tempDiv, regex);
        element.html(tempDiv.innerHTML);
    }

    $(".search-field input").on("input", function () {
        const query = $(this).val().toLowerCase();

        $(".search-field").addClass("loading");

        const activeTabPath = $(".tabs__btn--active").data("tabs-path");
        const activeTabContent = $(`.tabs__content[data-tabs-target="${activeTabPath}"]`);

        // Minimum chars changed from 4 to 3
        if (query.length < 3) {
            clearHighlights();
            $(".tabs__content").removeClass("tabs__content--search-active tabs__content--active").show();
            activeTabContent.addClass("tabs__content--active");
            activeTabContent.find(".accordion__item").show();
            $(".search-field").removeClass("loading");
            $("#faq-search-status").text("");
            return;
        }

        $(".tabs__content").removeClass("tabs__content--search-active tabs__content--active").show();
        $(".accordion__item").show();
        clearHighlights();

        const words = query.trim().split(/\s+/);

        $(".accordion__item").each(function () {
            const titleElement = $(this).find(".accordion__top");
            const contentElement = $(this).find(".accordion__bottom");

            const title = titleElement.text().toLowerCase();
            const content = contentElement.text().toLowerCase();

            const matchFound = words.every((word) => title.includes(word) || content.includes(word));

            if (matchFound) {
                highlightText(titleElement, words);
                highlightText(contentElement, words);
                const tab = $(this).closest(".tabs__content");
                tab.addClass("tabs__content--search-active tabs__content--active");
            } else {
                $(this).hide();
            }
        });

        // After searching, hide tabs without any visible accordion items
        $(".tabs__content").each(function () {
            const visibleItems = $(this).find(".accordion__item:visible").length;
            if (visibleItems === 0) {
                // No results, hide this tab (including product link)
                $(this).hide();
            }
        });

        $(".tabs-mobile").removeClass("open");
        $(".tabs-list__ul").hide();

        $(".search-field").removeClass("loading");

        var visibleCount = $(".accordion__item:visible").length;
        var $status = $("#faq-search-status");
        $status.text("");
        requestAnimationFrame(function () {
            $status.text(visibleCount === 0 ? "No results found." : visibleCount + " result" + (visibleCount === 1 ? "" : "s") + " found.");
        });
    });

    $(".tabs__btn").on("click", function () {
        $(".search-field input").val("");
        clearHighlights();
        $(".tabs__content").removeClass("tabs__content--search-active tabs__content--active").show();
        $(".accordion__item").show();

        const activeTabPath = $(this).data("tabs-path");
        const activeTabContent = $(`.tabs__content[data-tabs-target="${activeTabPath}"]`);
        activeTabContent.addClass("tabs__content--active");

        // Focus on the first accordion item in the opened section
        setTimeout(function () {
            const firstItem = activeTabContent.find(".accordion__item:visible:first");
            if (firstItem.length) {
                const firstItemTop = firstItem.find(".accordion__top");
                if (firstItemTop.length) {
                    // Make it focusable if it isn't already
                    if (!firstItemTop.attr("tabindex")) {
                        firstItemTop.attr("tabindex", "-1");
                    }
                    firstItemTop.focus();
                } else {
                    // Fallback to the item itself
                    if (!firstItem.attr("tabindex")) {
                        firstItem.attr("tabindex", "-1");
                    }
                    firstItem.focus();
                }
            }
        }, 100);
    });
});
