"use client";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { socket } from "@/lib/socket";
import { useMe } from "@/hooks/useMe";
import { useJobs } from "@/hooks/useJobs";
import { Header, Status, kinds, tools, Kind } from "@/components/Forge";
import { ArrowUpRight, Inbox } from "lucide-react";
import Link from "next/link";
import Upload from "@/components/Upload";

function Workspace() {
  const params = useSearchParams();
  const first = kinds.find((k) => k === params.get("tool")) ?? "IMAGE";
  const [kind, set] = useState<Kind>(first);
  const [page, setPage] = useState(1);
  const client = useQueryClient();
  const router = useRouter();
  const me = useMe();
  const id = me.data?.data?.id;
  const { data, isLoading, isError, refetch } = useJobs(page);
  useEffect(() => {
    if (me.isError) router.replace("/login");
  }, [me.isError, router]);
  useEffect(() => {
    if (!id) return;
    const join = () => socket.emit("join", id);
    const update = () => client.invalidateQueries({ queryKey: ["jobs"] });
    socket.on("connect", join).on("jobUpdated", update).connect();
    if (socket.connected) join();
    return () => {
      socket.off("connect", join).off("jobUpdated", update).disconnect();
    };
  }, [client, id]);
  if (!id) return <main className="wrap work">Opening workspace…</main>;
  return (
    <main className="wrap work">
      <div className="eyebrow">
        <i /> Workspace
      </div>
      <h1>
        New job<em>.</em>
      </h1>
      <div className="station">
        <div className="switches">
          {kinds.map((k, i) => {
            const Icon = tools[k].icon;
            return (
              <button key={k} aria-pressed={kind === k} onClick={() => set(k)}>
                <Icon size={21} />
                {tools[k].name}
                <span className="meta">0{i + 1}</span>
              </button>
            );
          })}
        </div>
        <Upload key={kind} kind={kind} reset={() => setPage(1)} />
      </div>
      <div className="sectionTitle">
        <h2>Job history</h2>
        <span className="meta">{data?.pagination?.totalJobs ?? 0} total</span>
      </div>
      {isLoading ? (
        "Loading jobs…"
      ) : isError ? (
        <button onClick={() => refetch()}>Couldn’t load jobs. Retry ↗</button>
      ) : !data?.jobs.length ? (
        <div className="empty">
          <Inbox /> Your jobs will appear here after your first upload.
        </div>
      ) : (
        data.jobs.map(
          (job: {
            id: string;
            type: Kind;
            title: string;
            createdAt: string;
            status: string;
          }) => {
            const t = tools[job.type];
            return (
              <Link key={job.id} className="job" href={"/jobs/" + job.id}>
                <t.icon size={23} />
                <strong>{job.title}</strong>
                <span>{t.name}</span>
                <time>
                  {new Date(job.createdAt).toLocaleString(undefined, {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </time>
                <Status value={job.status} />
                <ArrowUpRight size={18} />
              </Link>
            );
          },
        )
      )}
      {(page > 1 || data?.pagination?.totalPages > 1) && (
        <div className="row pager">
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>
            ← Previous
          </button>
          Page {page}
          <button
            disabled={!data || page >= data.pagination.totalPages}
            onClick={() => setPage(page + 1)}
          >
            Next →
          </button>
        </div>
      )}
    </main>
  );
}
export default function Dashboard() {
  return (
    <>
      <Header workspace />
      <Suspense>
        <Workspace />
      </Suspense>
    </>
  );
}
