import publicApi from "./publicApi";

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: string | null;
  last_login_at: string | null;
}

export interface PublicAuthResponse {
  token: string;
  user: PublicUser;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

/**
 * Public (citizen) auth API functions.
 * All functions use the publicApi instance (user_token) and unwrap response.data.data.
 */
export const publicAuthApi = {
  register: async (payload: RegisterPayload): Promise<PublicAuthResponse> => {
    const { data } = await publicApi.post("/auth/register", payload);
    return data.data;
  },

  login: async (payload: LoginPayload): Promise<PublicAuthResponse> => {
    const { data } = await publicApi.post("/auth/login", payload);
    return data.data;
  },

  logout: async (): Promise<void> => {
    await publicApi.post("/auth/logout");
  },

  getMe: async (): Promise<{ user: PublicUser }> => {
    const { data } = await publicApi.get("/auth/me");
    return data.data;
  },
};
