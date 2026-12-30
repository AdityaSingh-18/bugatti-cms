import { Link } from "react-router-dom";

import {
    ArrowUpRight,
    type LucideIcon,
} from "lucide-react";

import {
    motion,
    useReducedMotion,
} from "framer-motion";

type Props = {
    title: string;
    value: number | string;
    icon: LucideIcon;
    path: string;
    iconBg: string;
    iconColor: string;
    index: number;
    published?: number;
};

export const StatCard = ({
    title,
    value,
    icon: Icon,
    path,
    iconBg,
    iconColor,
    index,
    published,
}: Props) => {
    const reduceMotion = useReducedMotion();

    const loaded = typeof value === "number";

    const total = loaded ? value : 0;

    const drafts = total - (published ?? 0);

    const active = published ?? total;

    const percent = total
        ? (active / total) * 100
        : 0;

    return (
        <motion.div
            initial={reduceMotion ? false : {
                opacity: 0,
                y: 8,
            }}
            animate={{
                opacity: 1,
                y: 0,
            }}
            transition={{
                duration: 0.35,
                delay: reduceMotion ? 0 : index * 0.06,
            }}
        >
            <Link
                to={path}
                className="group flex h-full flex-col gap-4 rounded-2xl
                    border border-admin-border bg-admin-card p-5
                    shadow-admin-card transition-colors
                    hover:border-admin-primary/40"
            >
                {/* Statistics */}
                <div className="flex items-center gap-3">
                    <span
                        className={`grid size-10 shrink-0 place-items-center
                            rounded-xl ${iconBg} ${iconColor}`}
                    >
                        <Icon size={21} strokeWidth={1.7} />
                    </span>

                    <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-medium text-admin-muted">
                            {title}
                        </p>

                        <p className="text-2xl font-semibold tracking-tight
                            text-admin-text tabular-nums"
                        >
                            {value}
                        </p>
                    </div>

                    <ArrowUpRight
                        size={16}
                        className="shrink-0 self-start text-admin-muted/60
                            group-hover:text-admin-primary"
                    />
                </div>

                {/* Publication details */}
                <div className="mt-auto space-y-2.5">
                    <div className="flex flex-wrap justify-between gap-1
                        text-xs text-admin-muted tabular-nums"
                    >
                        {!loaded ? (
                            "—"
                        ) : published === undefined ? (
                            <span>
                                {total ? "In rotation" : "No quotes yet"}
                            </span>
                        ) : (
                            <>
                                <span>
                                    {published} published
                                </span>

                                <span>
                                    {drafts} {drafts === 1 ? "draft" : "drafts"}
                                </span>
                            </>
                        )}
                    </div>

                    {/* Publication progress */}
                    <div
                        aria-hidden="true"
                        className="h-1 overflow-hidden rounded-full bg-admin-sidebar"
                    >
                        <div
                            className={`h-full rounded-full bg-current
                                ${iconColor} motion-safe:transition-[width]
                                duration-500`}
                            style={{
                                width: `${percent}%`,
                            }}
                        />
                    </div>
                </div>
            </Link>
        </motion.div>
    );
};
