import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { User, UserRole } from '../types';

interface ProtectedRouteProps {
  currentUser: User | null;
  allowedRoles?: UserRole[];
  children: React.ReactElement;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  currentUser,
  allowedRoles,
  children,
}) => {
  const location = useLocation();

  if (!currentUser) {
    // Unauthenticated access attempt: Redirect instantly to /login
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(currentUser.role)) {
    // Role-Based URL Interception: User attempting to access unauthorized role path
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};
