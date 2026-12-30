import { Link } from "react-router-dom";

import { ChevronRight } from "lucide-react";

type Entry = {
    id: number;
    title: string;
    section: string;
    path: string;
    updatedAt?: string;
};

type Props = {
    items: Entry[];
    pending: boolean;
    partial: boolean;
};

const date = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
});

export const RecentlyUpdated = ({
    items,
    pending,
    partial,
}: Props) => {
    // Find the five most recently modified records
    const recent = items
        .map((item) => ({
            ...item,
            time: Date.parse(item.updatedAt ?? ""),
        }))
        .filter((item) => Number.isFinite(item.time))
        .sort((a, b) => b.time - a.time)
        .slice(0, 5);

    return (
        <section
            aria-label="Recently Updated"
            className="min-w-0 rounded-2xl border border-admin-border
                bg-admin-card shadow-admin-card"
        >
            {/* Header */}
            <h2
                className="border-b border-admin-border p-5
                    text-lg font-semibold tracking-tight"
            >
                Recently Updated
            </h2>

            {partial && (
                <p className="px-5 pt-3 text-xs text-admin-muted">
                    Some sections are unavailable.
                </p>
            )}

            {/* Updated content */}
            <div className="p-3">
                {recent.map((item) => (
                    <Link
                        key={`${item.path}-${item.id}`}
                        to={item.path}
                        className="flex items-center gap-3 rounded-xl
                            p-3 hover:bg-admin-sidebar"
                    >
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">
                                {item.title}
                            </p>

                            <p className="text-xs text-admin-muted">
                                {item.section}
                            </p>
                        </div>

                        <time
                            dateTime={item.updatedAt}
                            className="text-xs text-admin-muted"
                        >
                            {date.format(item.time)}
                        </time>

                        <ChevronRight
                            size={15}
                            className="shrink-0 text-admin-muted"
                        />
                    </Link>
                ))}

                {!recent.length && (
                    <p className="p-6 text-center text-sm text-admin-muted">
                        {pending
                            ? "Loading updates…"
                            : "No updates available."}
                    </p>
                )}
            </div>
        </section>
    );
};
