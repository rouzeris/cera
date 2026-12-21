import createContextHook from "@nkzw/create-context-hook";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createProduct,
  type CreateProductInput,
  localDataQueryKeys,
  readProducts,
  removeProduct,
  updateProduct,
} from "@/utils/local-data";

export type { Frequency, Product } from "@/utils/local-data";

export const [CosmeticsProvider, useCosmetics] = createContextHook(() => {
  const queryClient = useQueryClient();

  const query = useQuery({
    networkMode: "always",
    queryKey: localDataQueryKeys.cosmetics,
    queryFn: readProducts,
  });

  const addMutation = useMutation({
    networkMode: "always",
    mutationFn: (input: CreateProductInput) => createProduct(input),
    onSuccess: ({ products, routineConfig }) => {
      queryClient.setQueryData(localDataQueryKeys.cosmetics, products);
      queryClient.setQueryData(localDataQueryKeys.routineConfig, routineConfig);
    },
  });

  const removeMutation = useMutation({
    networkMode: "always",
    mutationFn: removeProduct,
    onSuccess: ({ products, routineConfig }) => {
      queryClient.setQueryData(localDataQueryKeys.cosmetics, products);
      queryClient.setQueryData(localDataQueryKeys.routineConfig, routineConfig);
    },
  });

  const updateMutation = useMutation({
    networkMode: "always",
    mutationFn: updateProduct,
    onSuccess: ({ products, routineConfig }) => {
      queryClient.setQueryData(localDataQueryKeys.cosmetics, products);
      queryClient.setQueryData(localDataQueryKeys.routineConfig, routineConfig);
    },
  });

  return {
    products: query.data || [],
    isLoading: query.isLoading,
    isAddingProduct: addMutation.isPending,
    addProduct: addMutation.mutate,
    isUpdatingProduct: updateMutation.isPending,
    updateProduct: updateMutation.mutate,
    removeProduct: removeMutation.mutate,
  };
});
