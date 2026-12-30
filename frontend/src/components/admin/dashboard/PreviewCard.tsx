import type { ReactNode } from "react";

import { Link } from "react-router-dom";

import { ArrowUpRight } from "lucide-react";

type Props = {
    title: string;
    path: string;
    label: string;
    resource: {
        isLoading: boolean;
        error: string | null;
        refetch: () => void;
    };
    children: ReactNode;
};

export const PreviewCard = ({
    title,
    path,
    label,
    resource,
    children,
}: Props) => {
    return (
        <section
            aria-label={title}
            className="flex min-w-0 flex-col rounded-2xl
                border border-admin-border bg-admin-card
                shadow-admin-card"
        >
            {/* Card header */}
            <header
                className="flex flex-wrap items-center justify-between
                    gap-2 border-b border-admin-border p-5"
            >
                <h2 className="text-lg font-semibold tracking-tight">
                    {title}
                </h2>

                <Link
                    to={path}
                    className="inline-flex items-center gap-2 text-sm
                        font-medium text-admin-primary hover:underline"
                >
                    {label}

                    <ArrowUpRight size={16} />
                </Link>
            </header>

            {/* Preview content */}
            <div className="flex flex-1 flex-col p-4">
                {resource.isLoading ? (
                    <div
                        role="status"
                        aria-label={`Loading ${title}`}
                        className="min-h-64 flex-1 rounded-xl
                            bg-admin-sidebar motion-safe:animate-pulse"
                    />
                ) : resource.error ? (
                    <div
                        role="alert"
                        className="m-auto py-10 text-center
                            text-sm text-admin-muted"
                    >
                        Could not load {title}.

                        <button
                            type="button"
                            onClick={resource.refetch}
                            className="ml-2 cursor-pointer underline"
                        >
                            Retry
                        </button>
                    </div>
                ) : children || (
                    <p className="m-auto py-10 text-sm text-admin-muted">
                        Nothing to preview yet.
                    </p>
                )}
            </div>
        </section>
    );
};
