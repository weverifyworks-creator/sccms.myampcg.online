import React, { useState, useEffect } from 'react';
import { User, UserPosition, AgentGroup } from '../types';
import { USER_POSITIONS } from '../constants';

interface ManageUserProfileModalProps {
  user: User;
  supervisor: User;
  onClose: () => void;
  onUpdateUser: (user: User) => void;
  agentGroups: AgentGroup[];
}

const ManageUserProfileModal: React.FC<ManageUserProfileModalProps> = ({ user, supervisor, onClose, onUpdateUser, agentGroups }) => {
  const [status, setStatus] = useState(user.employmentStatus);
  const [type, setType] = useState(user.employmentType);
  const [position, setPosition] = useState<UserPosition>(user.position || 'Unassigned');
  const [groupId, setGroupId] = useState(user.groupId || '');
  const [supervisorPassword, setSupervisorPassword] = useState('');
  const [error, setError] = useState('');
  const [isTypeChanged, setIsTypeChanged] = useState(false);

  useEffect(() => {
    setStatus(user.employmentStatus);
    setType(user.employmentType);
    setPosition(user.position || 'Unassigned');
    setGroupId(user.groupId || '');
    setIsTypeChanged(false);
    setSupervisorPassword('');
    setError('');
  }, [user]);

  const handleTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newType = e.target.value as User['employmentType'];
    setType(newType);
    if (newType !== user.employmentType) {
      setIsTypeChanged(true);
    } else {
      setIsTypeChanged(false);
    }
  };

  const handleSave = () => {
    setError('');
    if (isTypeChanged && supervisorPassword !== supervisor.password) {
      setError('Incorrect supervisor password. Employment type change not saved.');
      return;
    }

    onUpdateUser({
      ...user,
      employmentStatus: status,
      employmentType: type,
      position: position,
      groupId: groupId || undefined,
    });
    onClose();
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg border-t-8 border-blue-600 p-8">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Manage: {user.name}</h1>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>
      
      <div className="space-y-4">
        <div className="text-sm space-y-2 text-gray-900">
            <p><strong>Employee ID:</strong> <span className="font-mono bg-gray-100 p-1 rounded">{user.empId}</span></p>
            <p><strong>Username:</strong> <span className="font-mono bg-gray-100 p-1 rounded">{user.username}</span></p>
            {user.email && <p><strong>Email:</strong> <span className="font-mono bg-gray-100 p-1 rounded">{user.email}</span></p>}
            {user.phone && <p><strong>Phone:</strong> <span className="font-mono bg-gray-100 p-1 rounded">{user.phone}</span></p>}
        </div>

        <div className="p-4 border rounded-lg bg-gray-50">
          <h3 className="text-lg font-semibold text-gray-900 mb-3 text-center">Compliance Status</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="font-medium text-gray-900">Acknowledgement Agreement:</span>
              <span className={`px-3 py-1 text-xs font-bold rounded-full ${user.hasOnboarded ? 'bg-green-200 text-green-800' : 'bg-yellow-200 text-yellow-800'}`}>
                {user.hasOnboarded ? 'Completed' : 'Pending'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-medium text-gray-900">W-9 Form:</span>
               <span className={`px-3 py-1 text-xs font-bold rounded-full ${user.w9Completed ? 'bg-green-200 text-green-800' : 'bg-yellow-200 text-yellow-800'}`}>
                {user.w9Completed ? 'Completed' : 'Pending'}
              </span>
            </div>
          </div>
        </div>

        <div>
            <label htmlFor="employmentStatus" className="block text-gray-900 font-medium mb-1">Employment Status</label>
            <select
                id="employmentStatus"
                value={status}
                onChange={(e) => setStatus(e.target.value as User['employmentStatus'])}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white"
            >
                <option>Active</option>
                <option>Inactive</option>
                <option>Suspended</option>
            </select>
        </div>

        <div>
            <label htmlFor="employmentType" className="block text-gray-900 font-medium mb-1">Employment Type</label>
            <select
                id="employmentType"
                value={type}
                onChange={handleTypeChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white"
            >
                <option>Commission Based Employee</option>
                <option>Contract Employee</option>
            </select>
        </div>

        <div>
            <label htmlFor="position" className="block text-gray-900 font-medium mb-1">Position</label>
            <select
                id="position"
                value={position}
                onChange={(e) => setPosition(e.target.value as UserPosition)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white"
            >
                {USER_POSITIONS.map(pos => (
                    <option key={pos} value={pos}>{pos}</option>
                ))}
            </select>
        </div>

        <div>
            <label htmlFor="groupId" className="block text-gray-900 font-medium mb-1">Assign to Group/Area</label>
            <select id="groupId" value={groupId} onChange={(e) => setGroupId(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white">
                <option value="">Unassigned</option>
                {agentGroups.map(group => (
                    <option key={group.id} value={group.id}>{group.name}</option>
                ))}
            </select>
        </div>

        {isTypeChanged && (
             <div>
                <label htmlFor="supervisorPassword" className="block text-red-600 font-medium mb-1">Supervisor Password Required</label>
                <input
                    id="supervisorPassword"
                    type="password"
                    value={supervisorPassword}
                    onChange={(e) => setSupervisorPassword(e.target.value)}
                    className="w-full px-4 py-2 border border-red-300 rounded-lg focus:ring-red-500 focus:border-red-500"
                    placeholder="Enter your password to confirm change"
                />
                 <p className="text-xs text-gray-800 mt-1">Changing the employment type requires supervisor password verification.</p>
            </div>
        )}
        
        {error && <p className="text-red-500 text-sm text-center font-semibold">{error}</p>}
        
        <div className="flex justify-end gap-4 pt-4 border-t mt-6">
            <button onClick={onClose} className="py-2 px-6 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Cancel</button>
            <button onClick={handleSave} className="py-2 px-6 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700">Save Changes</button>
        </div>
      </div>
    </div>
  );
};

export default ManageUserProfileModal;