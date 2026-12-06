import { useQuery, useMutation, useQueryClient } from "@tanstack/vue-query";
import { api, assetApi, isLiveAssets } from "../api";
import { useWorkspaceStore } from "../stores/workspace";
import type { Design, NewDesign } from "@sizzle/schemas";
export function useWorkspaceData() {
  const query = useQueryClient();
  const ui = useWorkspaceStore();
  const designs = useQuery({
    queryKey: ["designs"],
    queryFn: () => api.designs.list(),
  });
  const templateSets = useQuery({
    queryKey: ["template-sets", "featured"],
    queryFn: () => api.templateSets.list({ limit: 4 }),
  });
  const templates = useQuery({
    queryKey: ["templates"],
    queryFn: () => api.templates.list(),
  });
  const assets = useQuery({
    queryKey: ["assets"],
    queryFn: () => assetApi.list(),
    // Signed previews expire after five minutes; refresh while the page is open.
    staleTime: isLiveAssets ? 0 : undefined,
    gcTime: isLiveAssets ? 0 : undefined,
    refetchInterval: isLiveAssets ? 4 * 60 * 1000 : false,
  });
  const storage = useQuery({
    queryKey: ["asset-storage"],
    enabled: isLiveAssets,
    queryFn: () => assetApi.storage!(),
  });
  const removeAsset = useMutation({
    mutationFn: (id: string) => assetApi.remove!(id),
    onSuccess: () => {
      void query.invalidateQueries({ queryKey: ["assets"] });
      void query.invalidateQueries({ queryKey: ["asset-storage"] });
    },
    onError: (error: Error) => ui.notify(error.message),
  });
  const orders = useQuery({
    queryKey: ["orders"],
    queryFn: () => api.orders.list(),
  });
  const onError = (error: Error) =>
    ui.notify(error.message || "Something went wrong. Please try again.");
  const refreshDesigns = () =>
    query.invalidateQueries({ queryKey: ["designs"] });
  const create = useMutation({
    mutationFn: (input: NewDesign) => api.designs.create(input),
    onSuccess: refreshDesigns,
    onError,
  });
  const rename = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      api.designs.rename(id, name),
    onSuccess: refreshDesigns,
    onError,
  });
  const duplicate = useMutation({
    mutationFn: (id: string) => api.designs.duplicate(id),
    onSuccess: () => {
      void refreshDesigns();
      ui.notify("A fresh copy, ready for your next idea.");
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.designs.remove(id),
    onSuccess: refreshDesigns,
    onError,
  });
  const restore = useMutation({
    mutationFn: (design: Design) => api.designs.restore(design),
    onSuccess: refreshDesigns,
    onError,
  });
  const upload = useMutation({
    mutationFn: (file: File) => assetApi.upload(file),
    onSuccess: () => {
      void query.invalidateQueries({ queryKey: ["assets"] });
      void query.invalidateQueries({ queryKey: ["asset-storage"] });
    },
    onError,
  });
  return {
    designs,
    templates,
    templateSets,
    assets,
    orders,
    create,
    rename,
    duplicate,
    remove,
    restore,
    upload,
    storage,
    removeAsset,
  };
}
