import { useQuery } from "@tanstack/react-query";
import { client, orpc } from "../lib/api";
export const useStore = () =>
  useQuery({ ...orpc.catalog.storefront.queryOptions(), staleTime: 30000 });
export const useAdmin = (enabled: boolean) =>
  useQuery({ ...orpc.admin.data.queryOptions(), enabled, retry: false });
export const useTraffic = (input: {
  from: number;
  to: number;
  interval: "day" | "week" | "month";
}) => useQuery(orpc.traffic.report.queryOptions({ input }));
export type Store = Awaited<ReturnType<typeof client.catalog.storefront>>;
export type Product = Store["products"][number];
export type Studio = Awaited<ReturnType<typeof client.admin.data>>;
