export interface Advert {
  _id: string;
  imageUrl: string;
  altText?: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
}

export interface AdvertListResponse {
  success: boolean;
  message?: string;
  data: {
    adverts: Advert[];
  };
}

export interface AdvertMutationResponse {
  success: boolean;
  message?: string;
}
