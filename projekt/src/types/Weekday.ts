export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const WEEKDAYS: { value: Weekday; label: string }[] = [
    { value: 1, label: "Pon" },
    { value: 2, label: "Wt" },
    { value: 3, label: "Śr" },
    { value: 4, label: "Czw" },
    { value: 5, label: "Pt" },
    { value: 6, label: "Sob" },
    { value: 0, label: "Nd" },
];
