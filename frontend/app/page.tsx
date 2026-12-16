"use client";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronDown } from "lucide-react";
import { Header, Footer, tools, kinds } from "@/components/Forge";
import { useMe } from "@/hooks/useMe";

export default function Home() {
  const { data } = useMe();
  const target = data?.data ? "/dashboard" : "/signup";
  return (
    <>
      <Header />
      <main className="wrap">
        <section className="hero">
          <div className="copy">
            <div className="eyebrow">
              <i /> Distributed job processing
            </div>
            <h1>
              File processing,
              <br />
              on <em>autopilot.</em>
            </h1>
            <p>
              Compress images, extract text, and clean up data. Drop in a file
              and track every job in real time.
            </p>
            <div className="actions">
              <Link href={target} className="btn primary">
                {data?.data ? "Open dashboard" : "Start processing"}{" "}
                <ArrowRight size={19} />
              </Link>
              <a className="more" href="#tools">
                Explore tools <ChevronDown size={16} />
              </a>
            </div>
          </div>
          <div
            className="machine"
            role="img"
            aria-label="Illustration of the QueueForge file processing machine"
          />
        </section>
        <section id="tools">
          <div className="sectionTitle">
            <h2>Processing tools</h2>
            <span className="meta">[ 04 tools ]</span>
          </div>
          <div className="catalog">
            {kinds.map((kind, i) => {
              const t = tools[kind];
              return (
                <Link href={target + "?tool=" + kind} key={kind}>
                  <div className="row">
                    <t.icon size={30} strokeWidth={1.65} />
                    <span className="meta">0{i + 1}</span>
                  </div>
                  <h3>
                    {t.name}
                    <ArrowUpRight size={19} />
                  </h3>
                  <p>{t.detail}</p>
                </Link>
              );
            })}
          </div>
        </section>
        <section id="process">
          <div className="eyebrow">
            <i /> How it works
          </div>
          <h2>From upload to output.</h2>
          <div className="steps">
            {[
              "Choose a tool and upload your file.",
              "Follow the job as it moves through the queue.",
              "Open your results from the dashboard.",
            ].map((s, i) => (
              <div key={s}>
                <b>0{i + 1}</b>
                {s}
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
