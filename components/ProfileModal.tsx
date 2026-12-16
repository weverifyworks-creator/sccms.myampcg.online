
import React, { useState, useRef } from 'react';
import { User } from '../types';

interface ProfileModalProps {
  user: User;
  onUpdateUser: (user: User) => void;
  onClose: () => void;
  onAction: (action: string) => void;
}

const ProfileModal: React.FC<ProfileModalProps> = ({ user, onUpdateUser, onClose, onAction }) => {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [photoPreview, setPhotoPreview] = useState(user.profilePhoto || '');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getInitials = (nameStr: string) => {
    return nameStr.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const handlePhotoClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    
    const updatedUser: User = {
      ...user,
      name,
      email,
      phone,
      password: password || user.password,
      profilePhoto: photoPreview,
    };

    onUpdateUser(updatedUser);
    setSuccess('Profile updated successfully!');
    setPassword('');
    setConfirmPassword('');
    setTimeout(() => {
        setSuccess('');
    }, 2500);
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-md border-t-8 border-blue-600 p-8">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>

      <div className="flex flex-col items-center mb-6">
        <div className="relative">
          {photoPreview ? (
            <img src={photoPreview} alt="Profile" className="w-24 h-24 rounded-full object-cover border-4 border-gray-200" />
          ) : (
            <div className="w-24 h-24 rounded-full bg-blue-500 text-white flex items-center justify-center text-3xl font-bold border-4 border-gray-200">
              {getInitials(user.name)}
            </div>
          )}
          <button onClick={handlePhotoClick} className="absolute bottom-0 right-0 bg-white p-1 rounded-full shadow-md hover:bg-gray-100" title="Change profile photo">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-600" viewBox="0 0 20 20" fill="currentColor"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" /></svg>
          </button>
          <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/png, image/jpeg, image/gif" />
        </div>
      </div>

      <div className="text-left mb-6 space-y-2 p-4 bg-gray-50 rounded-lg border">
          <p className="text-gray-900"><strong>Employee ID:</strong> <span className="font-mono bg-white p-1 rounded">{user.empId}</span></p>
          <p className="text-gray-900"><strong>Username:</strong> <span className="font-mono bg-white p-1 rounded">{user.username}</span></p>
      </div>
      
      <div className="mb-6 p-4 border rounded-lg bg-gray-50">
        <h3 className="text-lg font-semibold text-gray-900 mb-3 text-center">Compliance Status</h3>
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="font-medium text-gray-900">Acknowledgement Agreement:</span>
            {user.hasOnboarded ? (
              <span className="px-3 py-1 text-xs font-bold text-green-800 bg-green-200 rounded-full">Completed</span>
            ) : (
              <span className="px-3 py-1 text-xs font-bold text-yellow-800 bg-yellow-200 rounded-full">Pending</span>
            )}
          </div>
          <div className="flex justify-between items-center">
            <span className="font-medium text-gray-900">W-9 Form:</span>
            {user.w9Completed ? (
              <span className="px-3 py-1 text-xs font-bold text-green-800 bg-green-200 rounded-full">Completed</span>
            ) : (
              <span className="px-3 py-1 text-xs font-bold text-yellow-800 bg-yellow-200 rounded-full">Pending</span>
            )}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
            <label htmlFor="profileName" className="block text-gray-900 font-medium mb-1">Agent Name</label>
            <input id="profileName" type="text" value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required/>
        </div>

        <div>
            <label htmlFor="profileEmail" className="block text-gray-900 font-medium mb-1">Contact Email</label>
            <input id="profileEmail" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="(Optional)" className="w-full px-4 py-2 border border-gray-300 rounded-lg"/>
        </div>

        <div>
            <label htmlFor="profilePhone" className="block text-gray-900 font-medium mb-1">Contact Phone</label>
            <input id="profilePhone" type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="(Optional)" className="w-full px-4 py-2 border border-gray-300 rounded-lg"/>
        </div>

        <fieldset className="pt-4 border-t">
           <legend className="sr-only">W-9 Actions</legend>
           {user.w9Completed && user.w9Data ? (
                <button type="button" onClick={() => onAction('toggleViewW9')} className="w-full text-center py-2 px-4 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700">
                    View My W-9
                </button>
           ) : (
                <button type="button" onClick={() => onAction('toggleW9Form')} className="w-full text-center py-2 px-4 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700">
                    Complete W-9 Form
                </button>
           )}
        </fieldset>
        
        <fieldset className="pt-4 border-t">
            <legend className="text-sm text-gray-800 mb-2">Leave password fields blank to keep your current password.</legend>
            <div>
                <label htmlFor="newPassword" className="block text-gray-900 font-medium mb-1">New Password</label>
                <input id="newPassword" type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            </div>
            <div className="mt-4">
                <label htmlFor="confirmPassword" className="block text-gray-900 font-medium mb-1">Confirm New Password</label>
                <input id="confirmPassword" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            </div>
        </fieldset>

        {error && <p className="text-red-500 text-sm text-center">{error}</p>}
        {success && <p className="text-green-600 text-sm text-center">{success}</p>}
        <button type="submit" className="mt-2 w-full px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors">
            Update Profile
        </button>
      </form>
    </div>
  );
};

export default ProfileModal;