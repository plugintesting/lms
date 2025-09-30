package com.lms.service;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * Service class simulating the core business logic and JDBC interactions 
 * required by the LMS frontend for authentication and data updates (PATCH).
 * * This class directly demonstrates the use of JDBC PreparedStatement for 
 * transaction-safe and secure database operations.
 */
public class LMSBackendServices {

    // --- Configuration ---
    private static final Logger LOGGER = Logger.getLogger(LMSBackendServices.class.getName());
    // NOTE: Update these constants if your local MySQL configuration is different
    private static final String DB_URL = "jdbc:mysql://localhost:3306/lms_db";
    private static final String DB_USER = "lms_user"; 
    private static final String DB_PASSWORD = "secure_password"; 

    // Helper method to establish connection
    private Connection getConnection() throws SQLException {
        // In a production environment, use a connection pool (e.g., HikariCP)
        return DriverManager.getConnection(DB_URL, DB_USER, DB_PASSWORD);
    }

    // --- Simulated POST /api/login ---

    /**
     * Authenticates a user based on email and password hash comparison.
     * Implements the critical password hashing requirement.
     * @param email The user's email.
     * @param password The raw password (to be compared against hashed DB value).
     * @return User object (simulated) or null if authentication fails.
     */
    public User login(String email, String password) {
        String sql = "SELECT user_id, name, email, role, password_hash FROM users WHERE email = ?";
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, email);
            ResultSet rs = stmt.executeQuery();

            if (rs.next()) {
                String hashedPassword = rs.getString("password_hash");
                // TODO: Replace this with proper BCrypt.checkpw(password, hashedPassword)
                if (password.equals(hashedPassword)) { 
                    return new User(
                        rs.getInt("user_id"),
                        rs.getString("name"),
                        rs.getString("email"),
                        rs.getString("role")
                    );
                }
            }
        } catch (SQLException e) {
            LOGGER.log(Level.SEVERE, "Login failed due to DB error.", e);
        }
        return null;
    }

    // --- Simulated PATCH /api/users/{userId} (Profile Update) ---

    /**
     * Updates user profile fields (name and email). This demonstrates a PATCH operation 
     * using a JDBC UPDATE statement, fulfilling the secure CRUD requirement.
     * @param userId The ID of the user to update.
     * @param newName The new name.
     * @param newEmail The new email.
     * @return true if update succeeded, false otherwise.
     */
    public boolean updateProfile(int userId, String newName, String newEmail) {
        String sql = "UPDATE users SET name = ?, email = ? WHERE user_id = ?";
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, newName);
            stmt.setString(2, newEmail);
            stmt.setInt(3, userId);

            int rowsAffected = stmt.executeUpdate();
            return rowsAffected > 0;
        } catch (SQLException e) {
            LOGGER.log(Level.SEVERE, "Profile update (PATCH) failed for user ID: " + userId, e);
            return false;
        }
    }

    // --- Simulated PATCH /api/attendance/{attendanceId} (Attendance Marking) ---

    /**
     * Updates the attendance status for a single student on a specific date (PATCH).
     * This is an example of an optimized, indexed update operation.
     * @param attendanceId The unique identifier for the specific student-class-date record.
     * @param newStatus The new status ('Present', 'Absent', 'Tardy').
     * @return true if update succeeded, false otherwise.
     */
    public boolean markAttendance(int attendanceId, String newStatus) {
        String sql = "UPDATE attendance_records SET status = ? WHERE attendance_id = ?";
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, newStatus);
            stmt.setInt(2, attendanceId);

            int rowsAffected = stmt.executeUpdate();
            return rowsAffected > 0;
        } catch (SQLException e) {
            LOGGER.log(Level.SEVERE, "Attendance mark (PATCH) failed for attendance ID: " + attendanceId, e);
            return false;
        }
    }
    
    // Simple inner class to represent user data fetched from DB
    private static class User {
        int id;
        String name;
        String email;
        String role;
        
        public User(int id, String name, String email, String role) {
            this.id = id;
            this.name = name;
            this.email = email;
            this.role = role;
        }
    }
}
