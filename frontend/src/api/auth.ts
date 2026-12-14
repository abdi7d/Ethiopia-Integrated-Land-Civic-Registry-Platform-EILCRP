import api from "../api";

export interface LoginResponse {
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    username: string | null;
    role: string | null;
  };
}

export const authApi = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const { data } = await api.post("/la/login", { email, password });
    // Backend now returns { status, message, data: { token, user } }
    return data.data;
  },

  logout: async (): Promise<void> => {
    await api.post("/la/logout");
  },
};
