import { create } from "zustand";

export const useTrainingBlocksStore = create((set) => ({
  blocks: [],
  loading: false,
  error: null,
  setLoading: () => set({ blocks: [], loading: true, error: null }),
  setBlocks: (blocks) => set({ blocks, loading: false, error: null }),
  setError: (error) => set({ loading: false, error }),
  upsertBlock: (block) =>
    set((state) => {
      const exists = state.blocks.some((item) => item.id === block.id);
      return {
        blocks: exists
          ? state.blocks.map((item) => (item.id === block.id ? block : item))
          : [...state.blocks, block],
      };
    }),
  removeBlock: (id) =>
    set((state) => ({
      blocks: state.blocks.filter((block) => block.id !== id),
    })),
  clearBlocks: () => set({ blocks: [], loading: false, error: null }),
}));
