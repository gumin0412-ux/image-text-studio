"use strict";

const $ = id => document.getElementById(id);
const canvas = $("canvas");
const ctx = canvas.getContext("2d");

const defaults = {
    text: "",
    fontSize: 48,
    color: "#ffffff",
    font: "Arial",
    align: "center",
    posX: 400,
    posY: 300,
    opacity: 100,
    bold: false,
    shadow: true,
    background: "#1e293b"
};

const fonts = ["Arial", "sans-serif", "serif", "monospace"];
const aligns = ["left", "center", "right"];
const allowedTypes = ["image/png", "image/jpeg", "image/webp"];

let image = null;
let imageRequestId = 0;
let dragging = false;

function status(message) {
    $("status").textContent = message;
}

function getSettings() {
    return {
        text: $("text").value,
        fontSize: Number($("fontSize").value),
        color: $("color").value,
        font: $("font").value,
        align: $("align").value,
        posX: Number($("posX").value),
        posY: Number($("posY").value),
        opacity: Number($("opacity").value),
        bold: $("bold").checked,
        shadow: $("shadow").checked,
        background: $("background").value
    };
}

function applySettings(settings) {
    for (const [key, value] of Object.entries(settings)) {
        if (typeof value === "boolean") {
            $(key).checked = value;
        } else {
            $(key).value = value;
        }
    }

    draw();
}

function draw() {
    const s = getSettings();

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = s.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (image) {
        const scale = Math.min(
            canvas.width / image.width,
            canvas.height / image.height
        );

        const w = image.width * scale;
        const h = image.height * scale;

        ctx.drawImage(
            image,
            (canvas.width - w) / 2,
            (canvas.height - h) / 2,
            w,
            h
        );
    }

    ctx.save();

    ctx.font = (s.bold ? "bold " : "") +
        s.fontSize + "px " + s.font;

    ctx.fillStyle = s.color;
    ctx.textAlign = s.align;
    ctx.textBaseline = "middle";
    ctx.globalAlpha = s.opacity / 100;

    if (s.shadow) {
        ctx.shadowColor = "#000000";
        ctx.shadowBlur = 5;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
    }

    const lines = s.text.split(/\r?\n/);

    lines.forEach((line, index) => {
        ctx.fillText(
            line,
            s.posX,
            s.posY + index * s.fontSize * 1.2
        );
    });

    ctx.restore();
}

$("imageFile").addEventListener("change", event => {
    const requestId = ++imageRequestId;
    const file = event.target.files[0];

    if (!file) return;

    if (!allowedTypes.includes(file.type)) {
        status("지원하지 않는 이미지 형식입니다.");
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        status("이미지는 10MB 이하만 가능합니다.");
        return;
    }

    event.target.value = "";
    const url = URL.createObjectURL(file);
    const loaded = new Image();

    loaded.onload = () => {
        URL.revokeObjectURL(url);
        if (requestId !== imageRequestId) return;
        if (loaded.naturalWidth * loaded.naturalHeight > 25000000) {
            status("이미지 해상도가 너무 큽니다.");
            return;
        }
        image = loaded;
        $("removeImage").disabled = false;
        draw();
        status("이미지 불러오기 완료");
    };

    loaded.onerror = () => {
        URL.revokeObjectURL(url);
        if (requestId === imageRequestId) {
            status("이미지 파일을 읽을 수 없습니다.");
        }
    };

    loaded.src = url;
});

function clearImage() {
    imageRequestId++;
    image = null;
    $("imageFile").value = "";
    $("removeImage").disabled = true;
}

$("removeImage").onclick = () => {
    clearImage();
    draw();
    status("이미지 제거 완료");
};

Object.keys(defaults).forEach(key => {
    $(key).addEventListener("input", draw);
    $(key).addEventListener("change", draw);
});

function setTextPosition(x, y) {
    $("posX").value = Math.max(0, Math.min(canvas.width, x));
    $("posY").value = Math.max(0, Math.min(canvas.height, y));

    draw();
}

function moveText(event) {
    const rect = canvas.getBoundingClientRect();

    const x = Math.round(
        (event.clientX - rect.left) * canvas.width / rect.width
    );

    const y = Math.round(
        (event.clientY - rect.top) * canvas.height / rect.height
    );

    setTextPosition(x, y);
}

canvas.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const step = event.shiftKey ? 10 : 1;
    let x = $("posX").valueAsNumber;
    let y = $("posY").valueAsNumber;

    switch (event.key) {
        case "ArrowLeft":
            x -= step;
            break;
        case "ArrowRight":
            x += step;
            break;
        case "ArrowUp":
            y -= step;
            break;
        case "ArrowDown":
            y += step;
            break;
        default:
            return;
    }

    event.preventDefault();
    setTextPosition(x, y);
});

canvas.addEventListener("pointerdown", event => {
    dragging = true;
    canvas.setPointerCapture(event.pointerId);
    moveText(event);
});

canvas.addEventListener("pointermove", event => {
    if (dragging) moveText(event);
});

["pointerup", "pointercancel", "lostpointercapture"].forEach(type => {
    canvas.addEventListener(type, () => {
        dragging = false;
    });
});

function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function saveImage(type, filename) {
    try {
        canvas.toBlob(blob => {
            if (!blob || blob.type !== type) {
                status("이미지 생성에 실패했습니다.");
                return;
            }

            downloadBlob(blob, filename);
            status(filename + " 다운로드 완료");
        }, type, 0.92);
    } catch {
        status("이미지를 저장할 수 없습니다.");
    }
}

$("savePNG").onclick = () => {
    saveImage("image/png", "image-text.png");
};

$("saveJPG").onclick = () => {
    saveImage("image/jpeg", "image-text.jpg");
};

$("saveJSON").onclick = () => {
    const project = {
        version: 1,
        settings: getSettings()
    };

    const blob = new Blob(
        [JSON.stringify(project, null, 2)],
        { type: "application/json" }
    );

    downloadBlob(blob, "image-text-project.json");
    status("작업 설정 JSON 저장 완료");
};

function numberValue(value, min, max, fallback) {
    if (typeof value !== "number" ||
        !Number.isFinite(value)) {
        return fallback;
    }

    return Math.max(min, Math.min(max, value));
}

function validColor(value, fallback) {
    return typeof value === "string" &&
        /^#[0-9a-f]{6}$/i.test(value)
        ? value : fallback;
}

function validateSettings(s) {
    if (!s || typeof s !== "object" || Array.isArray(s)) {
        throw new Error("잘못된 설정");
    }

    return {
        text: typeof s.text === "string"
            ? s.text.slice(0, 500) : defaults.text,

        fontSize: numberValue(s.fontSize, 10, 150, 48),
        color: validColor(s.color, defaults.color),

        font: fonts.includes(s.font)
            ? s.font : defaults.font,

        align: aligns.includes(s.align)
            ? s.align : defaults.align,

        posX: numberValue(s.posX, 0, 800, 400),
        posY: numberValue(s.posY, 0, 600, 300),
        opacity: numberValue(s.opacity, 0, 100, 100),

        bold: typeof s.bold === "boolean"
            ? s.bold : defaults.bold,

        shadow: typeof s.shadow === "boolean"
            ? s.shadow : defaults.shadow,

        background: validColor(
            s.background,
            defaults.background
        )
    };
}

$("jsonFile").addEventListener("change", async event => {
    const file = event.target.files[0];

    if (!file) return;

    try {
        if (file.size > 1024 * 1024) {
            throw new Error("설정 파일 용량 초과");
        }

        const project = JSON.parse(await file.text());

        if (!project || project.version !== 1) {
            throw new Error("지원하지 않는 프로젝트 버전");
        }

        const settings = validateSettings(project.settings);

        applySettings(settings);
        status("작업 설정 불러오기 완료");
    } catch {
        status("잘못된 JSON 파일입니다. 기존 작업을 유지합니다.");
    } finally {
        event.target.value = "";
    }
});

$("reset").onclick = () => {
    if (!confirm("모든 편집 내용을 초기화할까요?")) return;

    clearImage();
    $("jsonFile").value = "";

    applySettings(defaults);
    status("초기화 완료");
};

applySettings(defaults);



// KTX-청룡 기본 이미지 자동 불러오기
function loadDefaultTrain() {
    const requestId = ++imageRequestId;
    const train = new Image();

    train.onload = () => {
        if (requestId !== imageRequestId) return;

        image = train;
        $("removeImage").disabled = false;
        draw();
        status("KTX-청룡 이미지 불러오기 완료");
    };

    train.onerror = () => {
        if (requestId === imageRequestId) {
            status("이미지를 선택하세요.");
        }
    };

    train.src = "cheongryong.jpg";
}

loadDefaultTrain();
