import { type Hall } from "../types/Hall";

interface Props {
    hall: Hall;
    priceOf: (seat: number) => number;
    selected: number[];
    onToggle: (seats: number[]) => void;
}

function SeatPlan({ hall, priceOf, selected, onToggle }: Props) {
    return (
        <div className="my-4 flex flex-col items-center gap-2 overflow-x-auto">
            {Array.from({ length: hall.rows }, (_, row) => {
                const seats = Array.from({ length: hall.seatsPerRow }, (_, i) => row * hall.seatsPerRow + i + 1);
                return (
                    <div key={row} className="flex items-center gap-2">
                            <button type="button" className="w-24 px-2!" onClick={() => onToggle(seats)}>
                                Rząd {row + 1}
                            </button>
                        {seats.map((seat) => (
                            <button
                                key={seat}
                                type="button"
                                aria-pressed={selected.includes(seat)}
                                className={`w-16 border-2 px-0! py-1! normal-case! ${
                                    selected.includes(seat) ? "border-ink" : "border-transparent"
                                } bg-soft! text-ink!`}
                                onClick={() => onToggle([seat])}
                            >
                                <b>{seat}</b>
                                <span className="block text-xs">{priceOf(seat)} zł</span>
                            </button>
                        ))}
                    </div>
                );
            })}
        </div>
    );
}

export default SeatPlan;
