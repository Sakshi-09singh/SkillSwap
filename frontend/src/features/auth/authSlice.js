import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  user: null,
  isAuthenticated: false,
  loading: true,
  sessionError: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,

  reducers: {
    setCredentials: (state, action) => {
      state.user = action.payload;
      state.isAuthenticated = true;
      state.loading = false;
      state.sessionError = null;
    },

    logout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.loading = false;
      state.sessionError = null;
    },

    setLoading: (state, action) => {
      state.loading = action.payload;
    },

    setSessionError: (state, action) => {
      state.sessionError = action.payload;
    },
  },
});

export const {
  setCredentials,
  logout,
  setLoading,
  setSessionError,
} = authSlice.actions;

export default authSlice.reducer;