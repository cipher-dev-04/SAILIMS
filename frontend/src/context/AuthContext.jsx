import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in on mount
    const savedUser = localStorage.getItem('user');
    const token = localStorage.getItem('access_token');
    if (savedUser && token) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const response = await api.post('/auth/login', { email, password });
      const data = response.data;
      
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('refresh_token', data.refresh_token);
      
      const userObj = {
        id: data.user_id,
        email: data.email,
        name: data.name,
        role: data.role,
      };
      
      localStorage.setItem('user', JSON.stringify(userObj));
      setUser(userObj);
      return userObj;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    setUser(null);
    window.location.href = '/';
  };

  const registerStudent = async (studentData) => {
    const response = await api.post('/auth/register/student', studentData);
    return response.data;
  };

  const registerCollege = async (collegeData) => {
    const response = await api.post('/auth/register/college', collegeData);
    return response.data;
  };

  const registerGuide = async (guideData) => {
    const response = await api.post('/auth/register/guide', guideData);
    return response.data;
  };

  const registerCommittee = async (committeeData) => {
    const response = await api.post('/auth/register/committee', committeeData);
    return response.data;
  };

  const createHRD = async (hrdData) => {
    const response = await api.post('/auth/register/hrd', hrdData);
    return response.data;
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      login,
      logout,
      registerStudent,
      registerCollege,
      registerGuide,
      registerCommittee,
      createHRD,
      isAuthenticated: !!user,
      role: user?.role || null,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
