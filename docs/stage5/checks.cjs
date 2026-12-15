const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");

const { chromium } = require(
    path.join(
        process.env.LOCALAPPDATA,
        "stage5-tools",
        "node_modules",
        "playwright"
    )
);

const checks = JSON.parse(
    fs.readFileSync(
        path.join(__dirname, "fixed-checks.json"),
        "utf8"
    ).replace(/^\uFEFF/, "")
);

const output = process.argv[2] || "-";
const only = process.argv[3];
const results = [];

async function uploadImage(page) {
    const data = await page.evaluate(() => {
        const c = document.createElement("canvas");
        c.width = 80;
        c.height = 60;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#1976d2";
        ctx.fillRect(0, 0, 80, 60);
        return c.toDataURL("image/png").split(",")[1];
    });

    await page.locator("#imageFile").setInputFiles({
        name: "fixture.png",
        mimeType: "image/png",
        buffer: Buffer.from(data, "base64")
    });

    await page.waitForFunction(() =>
        document.querySelector("#status").textContent.includes(
            "이미지 불러오기 완료"
        )
    );
}

async function pixel(page) {
    return page.locator("#canvas").evaluate(c =>
        Array.from(c.getContext("2d").getImageData(10,10,1,1).data)
    );
}

async function setRange(page, id, value) {
    await page.locator(id).evaluate((el, v) => {
        el.value = String(v);
        el.dispatchEvent(new Event("input", { bubbles: true }));
    }, value);
}

async function uploadJSON(page, content) {
    await page.locator("#jsonFile").setInputFiles({
        name: "settings.json",
        mimeType: "application/json",
        buffer: Buffer.from(content, "utf8")
    });
}

const tests = {
    "S5-01": async page => {
        assert.equal(await page.locator("#canvas").getAttribute("width"), "800");
        assert.equal(await page.locator("#canvas").getAttribute("height"), "600");
        assert.equal(await page.locator("#text").inputValue(), "Hello World");
        return "Canvas 800x600, initial text correct";
    },

    "S5-02": async page => {
        const before = await page.locator("#canvas").evaluate(c => c.toDataURL());
        await page.locator("#text").fill("Stage 5 Test");
        await setRange(page, "#fontSize", 72);
        const after = await page.locator("#canvas").evaluate(c => c.toDataURL());
        assert.notEqual(before, after);
        return "Actual canvas image changed";
    },

    "S5-03": async page => {
        await uploadImage(page);
        assert.deepEqual(await pixel(page), [25,118,210,255]);
        return "PNG upload and canvas pixel verified";
    },

    "S5-04": async page => {
        await uploadJSON(page, JSON.stringify({
            version: 1,
            settings: {
                text: "Restored text",
                fontSize: 64,
                posX: 200,
                posY: 150
            }
        }));

        await page.waitForFunction(() =>
            document.querySelector("#text").value === "Restored text"
        );

        assert.equal(await page.locator("#fontSize").inputValue(), "64");
        assert.equal(await page.locator("#posX").inputValue(), "200");
        assert.equal(await page.locator("#posY").inputValue(), "150");

        return "JSON settings restored";
    },

    "S5-05": async page => {
        await page.locator("#text").fill("Keep previous text");
        await uploadJSON(page, "{invalid");

        await page.waitForFunction(() =>
            document.querySelector("#status").textContent.includes(
                "잘못된 JSON"
            )
        );

        assert.equal(
            await page.locator("#text").inputValue(),
            "Keep previous text"
        );

        return "Invalid JSON rejected without losing state";
    },

    "S5-06": async page => {
        const [download] = await Promise.all([
            page.waitForEvent("download"),
            page.locator("#savePNG").click()
        ]);

        const bytes = fs.readFileSync(await download.path());

        assert.equal(
            bytes.subarray(0,8).toString("hex"),
            "89504e470d0a1a0a"
        );

        assert.equal(bytes.readUInt32BE(16), 800);
        assert.equal(bytes.readUInt32BE(20), 600);

        return "PNG signature and dimensions verified";
    },

    "S5-07": async page => {
        await page.locator("#text").fill("Keep my text");
        await uploadImage(page);
        await page.locator("#removeImage").click();

        assert.deepEqual(await pixel(page), [30,41,59,255]);

        assert.equal(
            await page.locator("#text").inputValue(),
            "Keep my text"
        );

        return "Image removed; text preserved";
    },

    "S5-08": async page => {
        const button = page.locator("#removeImage");

        assert.equal(await button.isDisabled(), true);

        await uploadImage(page);
        assert.equal(await button.isEnabled(), true);

        await button.click();
        assert.equal(await button.isDisabled(), true);

        return "Remove button state verified";
    },

    "S5-09": async page => {
        const canvas = page.locator("#canvas");

        await canvas.focus();

        assert.equal(
            await canvas.evaluate(el => document.activeElement === el),
            true
        );

        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("ArrowDown");

        assert.equal(await page.locator("#posX").inputValue(), "401");
        assert.equal(await page.locator("#posY").inputValue(), "301");

        return "Keyboard movement X+1 Y+1";
    },

    "S5-10": async page => {
        await setRange(page, "#posX", 400);
        await setRange(page, "#posY", 300);
        await page.locator("#canvas").focus();

        await page.keyboard.press("Shift+ArrowRight");
        await page.keyboard.press("Shift+ArrowDown");

        assert.equal(await page.locator("#posX").inputValue(), "410");
        assert.equal(await page.locator("#posY").inputValue(), "310");

        await setRange(page, "#posX", 795);
        await setRange(page, "#posY", 3);

        await page.keyboard.press("Shift+ArrowRight");
        await page.keyboard.press("Shift+ArrowUp");

        assert.equal(await page.locator("#posX").inputValue(), "800");
        assert.equal(await page.locator("#posY").inputValue(), "0");

        return "Shift movement and boundary clamp verified";
    }
};

(async () => {
    const browser = await chromium.launch({ headless: true });

    try {
        for (const check of checks) {
            if (only && check.id !== only) continue;

            const context = await browser.newContext({
                acceptDownloads: true
            });

            const page = await context.newPage();

            page.setDefaultTimeout(5000);

            const errors = [];

            page.on("pageerror", error => errors.push(error.message));

            let status = "PASS";
            let actual;

            try {
                await page.goto(
                    pathToFileURL(
                        path.resolve(__dirname, "../../index.html")
                    ).href
                );

                actual = await tests[check.id](page);

                assert.equal(errors.length, 0);
            } catch (error) {
                status = "FAIL";
                actual = String(error.message).slice(0, 600);
            }

            results.push({
                id: check.id,
                title: check.title,
                expected: check.expected,
                actual,
                status
            });

            console.log(`${check.id}: ${status} - ${actual}`);

            await context.close();
        }

        if (output !== "-") {
            fs.writeFileSync(output, JSON.stringify(results, null, 2));
        }

        console.log(
            `PASS: ${results.filter(r => r.status === "PASS").length}/${results.length}`
        );
    } finally {
        await browser.close();
    }
})().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
