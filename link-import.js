"use strict";

const maxSheetBytes = 8 * 1024 * 1024;
let pendingSheetDownload;

window.onSheetDownload = (data, error) => {
    if (!pendingSheetDownload) return;
    const {resolve, reject} = pendingSheetDownload;
    pendingSheetDownload = null;
    if (error) reject(new Error(error));
    else resolve(Uint8Array.from(atob(data), c => c.charCodeAt(0)));
};

async function downloadSheetBytes(url) {
    if (window.AndroidBridge?.downloadSheet) {
        return new Promise((resolve, reject) => {
            pendingSheetDownload = {resolve, reject};
            AndroidBridge.downloadSheet(url.href);
        });
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    try {
        const response = await fetch(url, {credentials:"omit", referrerPolicy:"no-referrer", signal:controller.signal});
        if (!response.ok) throw new Error("Сервер вернул ошибку " + response.status + ".");
        if (Number(response.headers.get("content-length")) > maxSheetBytes) throw new Error("Файл больше 8 МБ.");
        const reader = response.body.getReader(), chunks = [];
        let size = 0;
        for (;;) {
            const {done, value} = await reader.read();
            if (done) break;
            size += value.length;
            if (size > maxSheetBytes) {
                await reader.cancel();
                throw new Error("Файл больше 8 МБ.");
            }
            chunks.push(value);
        }
        const result = new Uint8Array(size);
        let offset = 0;
        for (const chunk of chunks) {result.set(chunk, offset); offset += chunk.length;}
        return result;
    } finally {clearTimeout(timer);}
}

function sheetHttps(value) {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) throw new Error("Нужна HTTPS-ссылка на таблицу.");
    return url;
}

async function linkedWorkbookRows(value) {
    let url = sheetHttps(value);
    if (["disk.yandex.ru","disk.yandex.com","disk.360.yandex.ru","yadi.sk"].includes(url.hostname)) {
        const api = new URL("https://cloud-api.yandex.net/v1/disk/public/resources/download");
        api.searchParams.set("public_key", url.href);
        const info = JSON.parse(new TextDecoder().decode(await downloadSheetBytes(api)));
        if (!info.href) throw new Error("Диск не вернул файл. Проверьте доступ по ссылке.");
        url = sheetHttps(info.href);
    }
    const bytes = await downloadSheetBytes(url);
    return parseXlsxRows(bytes.buffer);
}

$("linkImportForm").addEventListener("submit", async event => {
    event.preventDefault();
    const button = $("importUrlBtn"), status = $("linkImportStatus");
    if (button.disabled) return;
    button.disabled = true;
    status.textContent = "Загружаем таблицу…";
    try {
        const rows = await linkedWorkbookRows($("importUrl").value.trim());
        importWorkbook(rows,true);
        status.textContent = $("toast").textContent;
    } catch (error) {
        status.textContent = error instanceof TypeError || error.name === "AbortError"
            ? "Не удалось получить таблицу. Проверьте интернет и доступ по ссылке. Можно скачать XLSX и выбрать «Импорт XLSX»."
            : error.message;
    } finally {button.disabled = false;}
});
