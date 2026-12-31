const MAX_DATA_LENGTH = 90_000;

export async function fileToDataUrl(file: File) {
    const image = await createImageBitmap(file).catch(() => {
        throw new Error(`Plik ${file.name} nie jest obsługiwanym obrazkiem.`);
    });
    const canvas = document.createElement("canvas");

    for (let size = 800; size >= 100; size *= 0.8) {
        const scale = Math.min(1, size / Math.max(image.width, image.height));
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        const context = canvas.getContext("2d")!;
        context.fillStyle = "white";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);

        const data = canvas.toDataURL("image/jpeg", 0.8);
        if (data.length <= MAX_DATA_LENGTH) {
            return data;
        }
    }
    throw new Error(`Obrazek ${file.name} jest za duży.`);
}
