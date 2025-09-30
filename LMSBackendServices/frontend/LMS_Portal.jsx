/**
 * Single-file React application simulating a Learning Management System (LMS) Portal.
 * This demonstrates role-based access, course listing, profile updates (PATCH), 
 * and teacher-driven attendance marking (PATCH).
 * * NOTE: All API interactions are simulated against a local JavaScript object to 
 * represent the Java/JDBC backend's functionality without a live server.
 * * Login as:
 * - Student: student@lms.edu / password
 * - Teacher: teacher@lms.edu / password
 */
import React, { useState, useEffect, useContext, createContext } from 'react';
import { ArrowLeft, User, BookOpen, Clock, LogOut, CheckSquare, XSquare } from 'lucide-react';

// --- Simulated Backend Database and API Functions ---

const initialDb = {
    users: {
        'student@lms.edu': { id: 101, name: 'Student Smith', email: 'student@lms.edu', role: 'student', password: 'password' },
        'teacher@lms.edu': { id: 201, name: 'Prof. Jones', email: 'teacher@lms.edu', role: 'teacher', password: 'password' },
    },
    // Simulates the Enrollments, Courses, and Teachers tables join (GET /api/students/{id}/courses)
    studentCourses: [
        { id: 1, title: 'CS 401 - Java REST APIs', teacher: 'Prof. Jones', semester: 'Fall 2025', code: 'CS401' },
        { id: 2, title: 'MA 101 - Calculus I', teacher: 'Dr. Lee', semester: 'Fall 2025', code: 'MA101' },
    ],
    // Simulates the Courses, Teachers, and Enrollments tables join for a Teacher (GET /api/teachers/{id}/courses)
    teacherCourses: [
        { id: 1, title: 'CS 401 - Java REST APIs', code: 'CS401', semester: 'Fall 2025' },
    ],
    // Detailed Roster for CS 401 - The Teacher's view for attendance marking (GET /api/courses/{courseId}/roster)
    rosters: {
        1: [ // Course ID 1: CS 401
            { studentId: 101, name: 'Student Smith', attendanceId: 1001, status: 'Present' },
            { studentId: 102, name: 'Alice Brown', attendanceId: 1002, status: 'Absent' },
            { studentId: 103, name: 'Charlie Davis', attendanceId: 1003, status: 'Tardy' },
            { studentId: 104, name: 'Eve Wilson', attendanceId: 1004, status: 'N/A' }, // N/A means not yet marked
        ]
    }
};

const api = {
    // POST /api/students/login
    login: (email, password, role) => {
        const user = initialDb.users[email];
        if (user && user.password === password && user.role === role) {
            return { ...user, token: 'fake-jwt-token' };
        }
        return null; // Simulated HTTP 401 Unauthorized
    },

    // PATCH /api/users/{userId} -> Corresponds to LMSBackendServices.updateProfile()
    updateProfile: (userId, newData) => {
        const userEntry = Object.values(initialDb.users).find(u => u.id === userId);
        if (userEntry) {
            // Update the simulated database
            userEntry.name = newData.name || userEntry.name;
            userEntry.email = newData.email || userEntry.email;
            return { success: true, user: userEntry }; // Simulated HTTP 200 OK
        }
        return { success: false };
    },
    
    // GET /api/courses/{courseId}/roster
    fetchRosterForMarking: (courseId) => {
        return initialDb.rosters[courseId] || [];
    },

    // PATCH /api/attendance/{attendanceId} -> Corresponds to LMSBackendServices.markAttendance()
    markAttendance: (attendanceId, newStatus) => {
        // Find and update the record in the simulated roster
        for (let courseId in initialDb.rosters) {
            const record = initialDb.rosters[courseId].find(r => r.attendanceId === attendanceId);
            if (record) {
                record.status = newStatus;
                return { success: true, record }; // Simulated HTTP 200 OK
            }
        }
        return { success: false }; // Simulated HTTP 404 Not Found
    }
};

// --- Context and State Management ---

const AuthContext = createContext(null);

const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [view, setView] = useState('login'); 
    const [currentCourse, setCurrentCourse] = useState(null);

    const handleLogin = (authenticatedUser) => {
        setUser(authenticatedUser);
        setView(authenticatedUser.role);
    };

    const handleLogout = () => {
        setUser(null);
        setView('login');
        setCurrentCourse(null);
    };
    
    const handleProfileUpdate = (updatedUser) => {
        if(user) {
            setUser(prev => ({ ...prev, ...updatedUser }));
            setView(user.role);
        } else {
            setUser(prev => ({ ...prev, ...updatedUser }));
            setView('login');
        }
    };

    return (
        <AuthContext.Provider value={{ user, view, setView, handleLogin, handleLogout, handleProfileUpdate, currentCourse, setCurrentCourse }}>
            {children}
        </AuthContext.Provider>
    );
};

// --- Components (Redacted for brevity, see code for full implementation) ---

const Navbar = () => {
    const { user, handleLogout, setView } = useContext(AuthContext);
    if (!user) return null;

    const handleViewChange = (newView) => {
        if (newView === 'home') {
             setView(user.role);
        } else {
             setView(newView);
        }
    }

    return (
        <nav className="bg-white shadow-md p-4 flex justify-between items-center w-full">
            <h1 className="text-2xl font-bold text-indigo-700">LMS Portal</h1>
            <div className="flex space-x-4">
                <button 
                    onClick={() => handleViewChange('home')}
                    className="flex items-center text-gray-600 hover:text-indigo-600 transition-colors"
                >
                    <BookOpen className="w-5 h-5 mr-1" />
                    Courses
                </button>
                <button 
                    onClick={() => handleViewChange('profile')}
                    className="flex items-center text-gray-600 hover:text-indigo-600 transition-colors"
                >
                    <User className="w-5 h-5 mr-1" />
                    Profile
                </button>
                <button 
                    onClick={handleLogout}
                    className="flex items-center text-red-600 hover:text-red-700 transition-colors font-semibold"
                >
                    <LogOut className="w-5 h-5 mr-1" />
                    Logout
                </button>
            </div>
        </nav>
    );
};

const LoginForm = () => {
    const { handleLogin } = useContext(AuthContext);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('student');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        
        const authenticatedUser = api.login(email, password, role);

        if (authenticatedUser) {
            handleLogin(authenticatedUser);
        } else {
            setError('Invalid credentials or role.');
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
            <div className="w-full max-w-md bg-white p-8 rounded-xl shadow-2xl">
                <h2 className="text-3xl font-extrabold text-gray-900 text-center mb-6">LMS Login</h2>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label htmlFor="role" className="block text-sm font-medium text-gray-700">Login As</label>
                        <select
                            id="role"
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md shadow-sm"
                        >
                            <option value="student">Student</option>
                            <option value="teacher">Teacher</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email Address</label>
                        <input
                            id="email"
                            name="email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                            placeholder={role === 'student' ? 'student@lms.edu' : 'teacher@lms.edu'}
                        />
                    </div>
                    <div>
                        <label htmlFor="password" className="block text-sm font-medium text-gray-700">Password</label>
                        <input
                            id="password"
                            name="password"
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                            placeholder="password"
                        />
                    </div>
                    {error && <p className="text-sm text-red-600 font-medium text-center">{error}</p>}
                    <div>
                        <button
                            type="submit"
                            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-lg font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all transform hover:scale-[1.01]"
                        >
                            Sign In
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const ProfileView = () => {
    const { user, handleProfileUpdate, setView } = useContext(AuthContext);
    const [name, setName] = useState(user.name);
    const [email, setEmail] = useState(user.email);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [message, setMessage] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setMessage('');

        // Simulates the PATCH /api/users/{id} call, handled by updateProfile() in LMSBackendServices
        const result = await api.updateProfile(user.id, { name, email });
        
        setIsSubmitting(false);

        if (result.success) {
            handleProfileUpdate(result.user); 
            setMessage('Profile updated successfully! (PATCH successful)');
        } else {
            setMessage('Error updating profile. Please try again.');
        }
    };
    
    const handleBack = () => setView(user.role);

    return (
        <div className="p-8 max-w-4xl mx-auto">
            <button onClick={handleBack} className="flex items-center text-indigo-600 hover:text-indigo-800 mb-6">
                <ArrowLeft className="w-5 h-5 mr-2" /> Back to Dashboard
            </button>
            <div className="bg-white p-6 rounded-xl shadow-lg">
                <h2 className="text-3xl font-bold text-gray-800 mb-6 flex items-center"><User className="w-7 h-7 mr-2"/> User Profile</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                        <h3 className="text-xl font-semibold mb-3 border-b pb-2 text-indigo-600">Current Details</h3>
                        <p className="mb-2"><span className="font-medium text-gray-700">Role:</span> <span className={`font-bold uppercase ${user.role === 'student' ? 'text-green-500' : 'text-purple-500'}`}>{user.role}</span></p>
                        <p className="mb-2"><span className="font-medium text-gray-700">ID:</span> {user.id}</p>
                        <p className="mb-2"><span className="font-medium text-gray-700">Name:</span> {user.name}</p>
                        <p className="mb-2"><span className="font-medium text-gray-700">Email:</span> {user.email}</p>
                    </div>
                    <div>
                        <h3 className="text-xl font-semibold mb-3 border-b pb-2 text-indigo-600">Update Information (PATCH)</h3>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label htmlFor="update-name" className="block text-sm font-medium text-gray-700">Name</label>
                                <input
                                    id="update-name"
                                    type="text"
                                    required
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>
                            <div>
                                <label htmlFor="update-email" className="block text-sm font-medium text-gray-700">Email</label>
                                <input
                                    id="update-email"
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>
                            {message && <p className={`text-sm font-medium ${message.includes('Error') ? 'text-red-600' : 'text-green-600'}`}>{message}</p>}
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-400 transition-colors"
                            >
                                {isSubmitting ? 'Updating...' : 'Save Changes'}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

const CourseCard = ({ course, onClick, role }) => (
    <div 
        onClick={() => onClick(course)}
        className="bg-white p-6 rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-300 cursor-pointer border-t-4 border-indigo-500"
    >
        <h3 className="text-xl font-bold text-gray-800 mb-1">{course.title}</h3>
        <p className="text-sm text-indigo-600 font-medium mb-3">{course.code}</p>
        <p className="text-sm text-gray-600"><span className="font-medium">Semester:</span> {course.semester}</p>
        {role === 'student' && <p className="text-sm text-gray-600"><span className="font-medium">Teacher:</span> {course.teacher}</p>}
        {role === 'teacher' && <p className="text-sm text-gray-600 font-semibold mt-2 text-purple-600">Click to Mark Attendance</p>}
    </div>
);

const StudentCourseView = () => {
    const { user, setView, setCurrentCourse } = useContext(AuthContext);
    const [courses] = useState(initialDb.studentCourses); // Using mock data directly

    const handleCourseClick = (course) => {
        setCurrentCourse(course);
        setView('courseDetail');
    };

    return (
        <div className="p-8 max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">Welcome back, {user.name}!</h2>
            <h3 className="text-2xl font-semibold text-indigo-700 mb-4 flex items-center"><BookOpen className="w-6 h-6 mr-2"/> Your Enrolled Courses (Fall 2025)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {courses.map(course => (
                    <CourseCard key={course.id} course={course} onClick={handleCourseClick} role="student" />
                ))}
            </div>
            {courses.length === 0 && <p className="text-gray-500">No courses found for this semester.</p>}
        </div>
    );
};

const TeacherCourseView = () => {
    const { user, setView, setCurrentCourse } = useContext(AuthContext);
    const [courses] = useState(initialDb.teacherCourses); // Using mock data directly

    const handleCourseClick = (course) => {
        setCurrentCourse(course);
        setView('attendanceMarker'); // Direct the teacher to the marking tool
    };

    return (
        <div className="p-8 max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">Welcome, {user.name}!</h2>
            <h3 className="text-2xl font-semibold text-purple-700 mb-4 flex items-center"><Clock className="w-6 h-6 mr-2"/> Courses to Manage</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {courses.map(course => (
                    <CourseCard key={course.id} course={course} onClick={handleCourseClick} role="teacher" />
                ))}
            </div>
            {courses.length === 0 && <p className="text-gray-500">No courses assigned this semester.</p>}
        </div>
    );
};

const AttendanceMarker = () => {
    const { currentCourse, setView, user } = useContext(AuthContext);
    const [roster, setRoster] = useState(() => {
        // Initialize state directly from the simulated DB
        return api.fetchRosterForMarking(currentCourse.id).map(s => ({ ...s, originalStatus: s.status }))
    });
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState('');
    const today = new Date().toLocaleDateString();

    const handleStatusChange = async (attendanceId, newStatus) => {
        // Optimistic update of local state
        setRoster(roster.map(student => 
            student.attendanceId === attendanceId ? { ...student, status: newStatus } : student
        ));
        
        // Simulating the PATCH /api/attendance/{attendanceId} call, handled by markAttendance() in LMSBackendServices
        setIsSaving(true);
        setMessage(`Marking attendance for ${attendanceId}...`);
        
        const result = await api.markAttendance(attendanceId, newStatus);
        
        setIsSaving(false);
        if (result.success) {
            setMessage(`Attendance updated for ID ${attendanceId} to ${newStatus}! (PATCH successful)`);
        } else {
            // Revert state on failure
            setRoster(roster.map(student => 
                student.attendanceId === attendanceId ? { ...student, status: student.originalStatus } : student
            ));
            setMessage('Failed to save attendance. (Backend Error, state reverted)');
        }
    };

    const handleBack = () => {
        setView(user.role);
    };
    
    const getStatusStyle = (status) => {
        switch (status) {
            case 'Present': return 'bg-green-100 text-green-700 border-green-400';
            case 'Absent': return 'bg-red-100 text-red-700 border-red-400';
            case 'Tardy': return 'bg-yellow-100 text-yellow-700 border-yellow-400';
            default: return 'bg-gray-100 text-gray-600 border-gray-400';
        }
    };

    if (!currentCourse) return <p className="p-8">Error: No course selected.</p>;

    return (
        <div className="p-8 max-w-5xl mx-auto">
            <button onClick={handleBack} className="flex items-center text-indigo-600 hover:text-indigo-800 mb-6">
                <ArrowLeft className="w-5 h-5 mr-2" /> Back to Courses
            </button>
            <div className="bg-white p-6 rounded-xl shadow-lg">
                <h2 className="text-3xl font-bold text-gray-800 mb-2">{currentCourse.title} - Attendance</h2>
                <p className="text-lg text-purple-600 font-medium mb-4 border-b pb-3">Marking Roster for: {today}</p>

                {message && <p className={`mb-4 p-2 rounded ${message.includes('successful') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{message}</p>}

                <div className="space-y-4">
                    {roster.map(student => (
                        <div key={student.studentId} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg shadow-sm">
                            <div className="flex-1">
                                <p className="text-lg font-semibold">{student.name}</p>
                                <p className="text-sm text-gray-500">ID: {student.studentId} | Attendance ID: {student.attendanceId}</p>
                            </div>
                            <div className="flex items-center space-x-2">
                                <span className={`px-3 py-1 text-sm font-bold rounded-full border ${getStatusStyle(student.status)} w-24 text-center`}>
                                    {student.status}
                                </span>
                                
                                <button
                                    onClick={() => handleStatusChange(student.attendanceId, 'Present')}
                                    disabled={student.status === 'Present' || isSaving}
                                    className="p-2 rounded-full text-white bg-green-500 hover:bg-green-600 disabled:bg-gray-300 transition-colors"
                                    title="Mark Present (PATCH)"
                                >
                                    <CheckSquare className="w-5 h-5" />
                                </button>
                                <button
                                    onClick={() => handleStatusChange(student.attendanceId, 'Absent')}
                                    disabled={student.status === 'Absent' || isSaving}
                                    className="p-2 rounded-full text-white bg-red-500 hover:bg-red-600 disabled:bg-gray-300 transition-colors"
                                    title="Mark Absent (PATCH)"
                                >
                                    <XSquare className="w-5 h-5" />
                                </button>
                                <button
                                    onClick={() => handleStatusChange(student.attendanceId, 'Tardy')}
                                    disabled={student.status === 'Tardy' || isSaving}
                                    className="p-2 rounded-full text-white bg-yellow-500 hover:bg-yellow-600 disabled:bg-gray-300 transition-colors"
                                    title="Mark Tardy (PATCH)"
                                >
                                    <Clock className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};


const App = () => {
    const { view, setView, currentCourse } = useContext(AuthContext); 

    const renderView = () => {
        switch (view) {
            case 'login': return <LoginForm />;
            case 'student': return <StudentCourseView />;
            case 'teacher': return <TeacherCourseView />;
            case 'profile': return <ProfileView />;
            case 'attendanceMarker': return <AttendanceMarker />;
            case 'courseDetail':
                return (
                    <div className="p-8">
                        <h2 className="text-3xl font-bold">Course Details: {currentCourse?.title}</h2>
                        <p className="text-gray-600">This view would show assignments, grades, and your attendance history (another GET query).</p>
                        <button onClick={() => setView('student')} className="mt-4 flex items-center text-indigo-600 hover:text-indigo-800"><ArrowLeft className="w-5 h-5 mr-2" /> Back to Courses</button>
                    </div>
                );
            default: return <LoginForm />;
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 font-[Inter]">
            {view !== 'login' && <Navbar />}
            <main>
                {renderView()}
            </main>
        </div>
    );
};

const RootApp = () => (
    <AuthProvider>
        <App />
    </AuthProvider>
);

export default RootApp;
