import { useEffect, useRef, useState } from "react";

function Description({ text }: { text: string }) {
    const [open, setOpen] = useState(false);
    const [long, setLong] = useState(false);
    const ref = useRef<HTMLParagraphElement>(null);

    useEffect(() => {
        const paragraph = ref.current!;
        const observer = new ResizeObserver(() => {
            if (!open) {
                setLong(paragraph.scrollHeight > paragraph.clientHeight);
            }
        });
        observer.observe(paragraph);
        return () => observer.disconnect();
    }, [open, text]);

    return (
        <div className="pt-2 text-sm text-ink/70">
            <p ref={ref} className={open ? "whitespace-pre-line" : "line-clamp-2 whitespace-pre-line"}>
                {text}
            </p>
            {long && (
                <button
                    type="button"
                    className="block bg-transparent! p-0! text-primary! normal-case! underline"
                    onClick={() => setOpen(!open)}
                >
                    {open ? "Pokaż mniej" : "Pokaż więcej"}
                </button>
            )}
        </div>
    );
}

export default Description;
