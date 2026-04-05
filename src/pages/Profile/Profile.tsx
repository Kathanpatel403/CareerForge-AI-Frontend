import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { updateProfile, changePassword } from '../../api/auth';
import { Camera, Lock, User as UserIcon, ArrowLeft, Loader2, ShieldCheck, Mail, Calendar, UserCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import './ProfileStyle.css';

type ActiveTab = 'overview' | 'edit' | 'password';

const Profile = () => {
  const { user, checkAuth } = useAuth();
  
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');

  // Update Profile State
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [profilePictureFile, setProfilePictureFile] = useState<File | null>(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState<string | null>(user?.profile_picture || null);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState({ type: '', text: '' });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Change Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      setProfilePicturePreview(user.profile_picture || null);
    }
  }, [user]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1 * 1024 * 1024) {
      setProfileMessage({ type: 'error', text: 'Image size must be under 1 MB' });
      return;
    }

    setProfilePictureFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setProfilePicturePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
    setProfileMessage({ type: '', text: '' });
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMessage({ type: '', text: '' });
    setIsUpdatingProfile(true);

    try {
      const formData = new FormData();
      formData.append('full_name', fullName);
      if (profilePictureFile) {
        formData.append('profile_picture', profilePictureFile);
      }

      await updateProfile(formData);
      setProfileMessage({ type: 'success', text: 'Profile updated successfully!' });
      await checkAuth();
      setTimeout(() => setActiveTab('overview'), 1500); 
    } catch (error: any) {
      setProfileMessage({ 
        type: 'error', 
        text: error.response?.data?.detail || 'Failed to update profile.' 
      });
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage({ type: '', text: '' });

    if (newPassword !== confirmNewPassword) {
      setPasswordMessage({ type: 'error', text: 'New passwords do not match' });
      return;
    }
    
    if (newPassword.length < 6) {
      setPasswordMessage({ type: 'error', text: 'Password must be at least 6 characters long' });
      return;
    }

    setIsChangingPassword(true);

    try {
      await changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_new_password: confirmNewPassword
      });
      
      setPasswordMessage({ type: 'success', text: 'Password changed successfully!' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setTimeout(() => setActiveTab('overview'), 1500);
    } catch (error: any) {
      setPasswordMessage({ 
        type: 'error', 
        text: error.response?.data?.detail || 'Failed to change password.' 
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  const formatDate = (date: any) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  return (
    <div className="profile-layout">
      <div className="profile-container">
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link to="/" className="tab-btn" style={{ background: 'transparent' }}>
            <ArrowLeft size={18} />
            Back to Home
          </Link>

        </div>

        <div className="profile-card">
          <div className="profile-dashboard-header">
            <div className="profile-main-user">
              <div className="profile-pic-edit">
                {profilePicturePreview ? (
                  <img src={profilePicturePreview} alt="Profile" className="profile-main-avatar" />
                ) : (
                  <div className="profile-main-avatar-placeholder">
                    {user?.full_name?.charAt(0).toUpperCase() || <UserIcon size={50}/>}
                  </div>
                )}
                {activeTab === 'edit' && (
                  <div className="edit-overlay" onClick={() => fileInputRef.current?.click()}>
                    <Camera size={32} />
                  </div>
                )}
              </div>
              <div className="profile-main-info">
                <h1>{user?.full_name}</h1>
                <p>{user?.email}</p>
                
                <div className="profile-action-tabs">
                  <button 
                    className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
                    onClick={() => setActiveTab('overview')}
                  >
                    Dashboard
                  </button>
                  <button 
                    className={`tab-btn ${activeTab === 'edit' ? 'active' : ''}`}
                    onClick={() => setActiveTab('edit')}
                  >
                    Edit Profile
                  </button>
                  <button 
                    className={`tab-btn ${activeTab === 'password' ? 'active' : ''}`}
                    onClick={() => setActiveTab('password')}
                  >
                    Security
                  </button>
                </div>
              </div>
            </div>
            
            <div className="profile-stats">
                 <UserCheck color="var(--color-primary)" size={48} opacity={0.3} />
            </div>
          </div>

          <div className="profile-tab-content">
            {activeTab === 'overview' && (
              <div className="profile-overview">
                <h2 style={{ marginBottom: '1.5rem', fontWeight: 800 }}>Account Details</h2>
                <div className="profile-info-grid">
                   <div className="info-item">
                     <label><UserIcon size={14} /> Full Name</label>
                     <p>{user?.full_name}</p>
                   </div>
                   <div className="info-item">
                     <label><Mail size={14} /> Email Address</label>
                     <p>{user?.email}</p>
                   </div>
                   <div className="info-item">
                     <label><Calendar size={14} /> Joined At</label>
                     <p>{formatDate(user?.created_at)}</p>
                   </div>
                   <div className="info-item" style={{ borderLeftColor: 'var(--color-accent)' }}>
                     <label><ShieldCheck size={14} /> Account Status</label>
                     <p>Active</p>
                   </div>
                </div>
              </div>
            )}

            {activeTab === 'edit' && (
              <div className="profile-edit-pane">
                <h2 style={{ marginBottom: '1.5rem', fontWeight: 800 }}>Update Profile Info</h2>
                {profileMessage.text && (
                  <div className={`alert-${profileMessage.type === 'error' ? 'error' : 'success'}`} style={{ marginBottom: '1.5rem' }}>
                    {profileMessage.text}
                  </div>
                )}
                <form onSubmit={handleUpdateProfile}>
                  <input type="file" ref={fileInputRef} className="file-input" onChange={handleFileChange} accept="image/*" />
                  
                  <div className="profile-field-group">
                    <label>Display Name</label>
                    <input 
                      className="profile-field-input" 
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      placeholder="Your full name"
                      required
                    />
                  </div>
                  
                  <div className="profile-field-group">
                    <label>Email Address</label>
                    <input 
                      className="profile-field-input" 
                      value={user?.email}
                      disabled
                    />
                    <small style={{ color: 'var(--color-text-muted)', marginTop: '0.5rem', display: 'block' }}>Email cannot be changed for security reasons.</small>
                  </div>
                  
                  <button type="submit" className="profile-submit-btn" disabled={isUpdatingProfile}>
                    {isUpdatingProfile ? <Loader2 className="spin" size={24} /> : 'Save Changes'}
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'password' && (
              <div className="profile-security-pane">
                <h2 style={{ marginBottom: '1.5rem', fontWeight: 800 }}>Account Security</h2>
                {passwordMessage.text && (
                  <div className={`alert-${passwordMessage.type === 'error' ? 'error' : 'success'}`} style={{ marginBottom: '1.5rem' }}>
                    {passwordMessage.text}
                  </div>
                )}
                <form onSubmit={handleChangePassword}>
                  <div className="profile-field-group">
                    <label>Current Password</label>
                    <input 
                      type="password"
                      className="profile-field-input" 
                      value={currentPassword}
                      onChange={e => setCurrentPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                    />
                  </div>
                  <div className="profile-field-group">
                    <label>New Password</label>
                    <input 
                      type="password"
                      className="profile-field-input" 
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                      required
                    />
                  </div>
                  <div className="profile-field-group">
                    <label>Confirm New Password</label>
                    <input 
                      type="password"
                      className="profile-field-input" 
                      value={confirmNewPassword}
                      onChange={e => setConfirmNewPassword(e.target.value)}
                      placeholder="Repeat new password"
                      required
                    />
                  </div>
                  
                  <button type="submit" className="profile-submit-btn" style={{ background: 'linear-gradient(135deg, #ef4444, #f43f5e)' }} disabled={isChangingPassword}>
                    {isChangingPassword ? <Loader2 className="spin" size={24} /> : (
                      <>
                        <Lock size={18} />
                        Update Security
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
