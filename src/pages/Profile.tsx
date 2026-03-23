import React, { useState, useEffect } from 'react';
import { User } from '../lib/types';

const Profile = () => {
    const [userData, setUserData] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const response = await fetch('/api/user');
                if (!response.ok) {
                    throw new Error('Network response was not ok.');
                }
                const data: User = await response.json();
                setUserData(data);
            } catch (err) {
                if (err instanceof Error) {
                    setError(`Error fetching user data: ${err.message}`);
                } else {
                    setError('An unknown error occurred.');
                }
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    const handleLanguageChange = (language: string) => {
        // Improved error handling
        try {
            // Assume we have some logic here that could throw
            if (!language) {
                throw new Error('Language must be defined.');
            }
            // Additional logic...
        } catch (error) {
            if (error instanceof Error) {
                setError(`Error changing language: ${error.message}`);
            }
        }
    };

    if (loading) {
        return <div>Loading...</div>;
    }

    return (
        <div>
            <h1>User Profile</h1>
            {error && <div>Error: {error}</div>}
            {userData ? (
                <div>
                    <p>Name: {userData.name ?? 'N/A'}</p>
                    <p>Email: {userData.email ?? 'N/A'}</p>
                    <button onClick={() => handleLanguageChange('en')}>Change Language</button>
                </div>
            ) : (
                <p>No user data available.</p>
            )}
        </div>
    );
};

export default Profile;