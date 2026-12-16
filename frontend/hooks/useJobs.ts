"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/lib/axios";

function pending(job?: { status: string }) {
    return !!job && ["CREATED", "QUEUED", "RUNNING"].includes(job.status);
}

export function useJob(id: string) {
    return useQuery({
        queryKey:["jobs", id],

        queryFn: async () => {

            const res = await api.get(`/jobs/${id}`);

            return res.data;

        },
        enabled: !!id,
        staleTime: 0,
        refetchInterval: query => pending(query.state.data?.data) ? 2500 : false,
    });
}

export function useJobs() {
    return useQuery({
        queryKey:["jobs"],
        staleTime: 0,
        // Recover from missed socket events while jobs are in flight.
        refetchInterval: query => query.state.data?.jobs?.some(pending) ? 10000 : false,

        queryFn: async () => {

            const res = await api.get("/jobs");

            return res.data;

        }
    });
}
