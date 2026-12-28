import api from "../../lib/axios";
import type { AdvertListResponse, AdvertMutationResponse } from "./advert-types";

export const advertService = {
  async getAll(): Promise<AdvertListResponse> {
    const { data } =
      await api.get<AdvertListResponse>("/adverts/admin/all");

    return data;
  },

  async create(formData: FormData): Promise<AdvertMutationResponse> {
    const { data } = await api.post<AdvertMutationResponse>(
      "/adverts",
      formData,
    );

    return data;
  },

  async updateStatus(
    id: string,
    isActive: boolean,
  ): Promise<AdvertMutationResponse> {
    const { data } = await api.patch<AdvertMutationResponse>(
      `/adverts/${id}/status`,
      { isActive },
    );

    return data;
  },

  async remove(id: string): Promise<AdvertMutationResponse> {
    const { data } = await api.delete<AdvertMutationResponse>(
      `/adverts/${id}`,
    );

    return data;
  },
};
