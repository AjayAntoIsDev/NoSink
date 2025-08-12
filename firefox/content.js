let observer = null;
let removedElements = {
    waterContainers: [],
    waterElements: [],
    balloons: [],
};

const STYLE_ID = "nosink-style";
const hideElementsCSS = `
  .sinkening-water, .sinkening-water-2 { display: none !important; }
  .floating-balloon-container { display: none !important; }
`;

function addHideCSS() {
    if (!document.getElementById(STYLE_ID)) {
        const style = document.createElement("style");
        style.id = STYLE_ID;
        style.textContent = hideElementsCSS;
        document.head.appendChild(style);
    }
}

function removeHideCSS() {
    const style = document.getElementById(STYLE_ID);
    if (style) {
        style.remove();
    }
}

function toggleNoSink(enabled) {
    if (location.hostname !== "summer.hackclub.com") return;

    if (enabled) {
        enableNoSink();
    } else {
        disableNoSink();
    }
}

function removeSinkeningClass(element) {
    if (element.classList?.contains("sinkening-container")) {
        element.classList.remove("sinkening-container");
        element.dataset.nosinkRemoved = "true";
    }
}

function muteAudio() {
    document.querySelectorAll("audio, video").forEach((el) => {
        el.muted = true;
        el.volume = 0;
    });
}

function unmuteAudio() {
    document.querySelectorAll("audio, video").forEach((el) => {
        el.muted = false;
        el.volume = 1;
    });
}

function isWaterContainer(element) {
    if (!element.classList) return false;

    const hasRequiredClasses =
        element.classList.contains("w-full") &&
        element.classList.contains("overflow-hidden");
    const hasWaterElements =
        element.querySelector(".sinkening-water") &&
        element.querySelector(".sinkening-water-2");

    return hasRequiredClasses && hasWaterElements;
}

function removeWaterContainer(container) {
    if (container.dataset.nosinkWaterRemoved) return;

    container.dataset.nosinkWaterRemoved = "true";
    removedElements.waterContainers.push({
        element: container,
        parent: container.parentNode,
        nextSibling: container.nextSibling,
    });

    container.remove();
}

function removeWaterElement(waterEl) {
    if (waterEl.dataset.nosinkWaterElRemoved) return;

    waterEl.dataset.nosinkWaterElRemoved = "true";
    removedElements.waterElements.push({
        element: waterEl,
        parent: waterEl.parentNode,
        nextSibling: waterEl.nextSibling,
    });

    waterEl.remove();
}

function hideBalloon(balloon) {
    if (balloon.dataset.nosinkBalloonHidden) return;

    balloon.dataset.nosinkBalloonHidden = "true";
    balloon.classList.add("hidden");
    removedElements.balloons.push(balloon);
}

function processElement(element) {
    if (!element || !element.classList) return;

    if (isWaterContainer(element)) {
        removeWaterContainer(element);
    }
    element.querySelectorAll?.("div.w-full.overflow-hidden").forEach((el) => {
        if (isWaterContainer(el)) removeWaterContainer(el);
    });

    if (
        element.classList.contains("sinkening-water") ||
        element.classList.contains("sinkening-water-2")
    ) {
        removeWaterElement(element);
    }
    element
        .querySelectorAll?.(".sinkening-water, .sinkening-water-2")
        .forEach(removeWaterElement);

    if (element.classList.contains("floating-balloon-container")) {
        hideBalloon(element);
    }
    element
        .querySelectorAll?.(".floating-balloon-container")
        .forEach(hideBalloon);

    if (element.classList.contains("sinkening-container")) {
        removeSinkeningClass(element);
    }
    element
        .querySelectorAll?.(".sinkening-container")
        .forEach(removeSinkeningClass);
}

function enableNoSink() {
    addHideCSS();
    muteAudio();

    const beforeCount = document.querySelectorAll(
        ".sinkening-container"
    ).length;
    processElement(document.documentElement);
    const afterCount = document.querySelectorAll(".sinkening-container").length;

    if (!observer) {
        observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === "childList") {
                    mutation.addedNodes.forEach((node) => {
                        processElement(node);
                        if (node.querySelectorAll) {
                            node.querySelectorAll("audio, video").forEach(
                                (el) => {
                                    el.muted = true;
                                    el.volume = 0;
                                }
                            );
                        }
                    });
                } else if (
                    mutation.type === "attributes" &&
                    mutation.target.classList
                ) {
                    const target = mutation.target;

                    if (mutation.attributeName === "class") {
                        if (target.classList.contains("sinkening-container")) {
                            removeSinkeningClass(target);
                        }
                        if (
                            target.classList.contains(
                                "floating-balloon-container"
                            )
                        ) {
                            hideBalloon(target);
                        }
                        const waterContainer = target.closest?.(
                            "div.w-full.overflow-hidden"
                        );
                        if (
                            waterContainer &&
                            isWaterContainer(waterContainer)
                        ) {
                            removeWaterContainer(waterContainer);
                        }
                    }
                }
            });
        });
    }

    observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "id"],
    });
}

function disableNoSink() {
    if (observer) {
        observer.disconnect();
    }

    removeHideCSS();
    unmuteAudio();

    const elements = document.querySelectorAll("[data-nosink-removed]");
    elements.forEach((el) => {
        if (!el.classList.contains("sinkening-container")) {
            el.classList.add("sinkening-container");
        }
        delete el.dataset.nosinkRemoved;
    });

    removedElements.waterContainers.forEach(
        ({ element, parent, nextSibling }) => {
            try {
                if (parent?.isConnected) {
                    parent.insertBefore(element, nextSibling);
                } else {
                    document.body.appendChild(element);
                }
                delete element.dataset.nosinkWaterRemoved;
            } catch (e) {}
        }
    );
    removedElements.waterContainers = [];

    removedElements.waterElements.forEach(
        ({ element, parent, nextSibling }) => {
            try {
                if (parent?.isConnected) {
                    parent.insertBefore(element, nextSibling);
                } else {
                    document.body.appendChild(element);
                }
                delete element.dataset.nosinkWaterElRemoved;
            } catch (e) {}
        }
    );
    removedElements.waterElements = [];

    removedElements.balloons.forEach((balloon) => {
        balloon.classList.remove("hidden");
        delete balloon.dataset.nosinkBalloonHidden;
    });
    removedElements.balloons = [];
}

(async () => {
    try {
        const response = await browser.runtime.sendMessage({
            type: "NOSINK_GET_TAB_ID",
        });
        const tabId = response?.tabId;
        let enabled = false;

        if (tabId) {
            const { nosinkEnabled = {} } = await browser.storage.local.get(
                "nosinkEnabled"
            );
            enabled = !!nosinkEnabled[tabId];
        }

        toggleNoSink(enabled);
    } catch (e) {
        toggleNoSink(false);
    }
})();

browser.runtime.onMessage.addListener((message) => {
    if (message?.type === "NOSINK_APPLY") {
        toggleNoSink(message.on);
    }
});

window.NOSINK = { toggle: toggleNoSink };
