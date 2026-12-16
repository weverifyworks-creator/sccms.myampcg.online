
import React, { useState } from 'react';
import { Lead } from '../types';

interface ClientIntakeFormProps {
  onClose: () => void;
  onSubmit?: (newLead: Omit<Lead, 'id' | 'submissionDate' | 'status'>) => void;
}

const ClientIntakeForm: React.FC<ClientIntakeFormProps> = ({ onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    fullName: '',
    companyName: '',
    email: '',
    phone: '',
    businessDescription: '',
    productsServices: '',
    targetAudience: '',
    competitors: '',
    currentUrl: '',
    websiteGoals: [] as string[],
    marketingGoals: [] as string[],
    budget: '',
    deadline: '',
    additionalInfo: '',
  });
  const [formSubmitted, setFormSubmitted] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, checked } = e.target;
    const key = name as 'websiteGoals' | 'marketingGoals';
    setFormData(prev => {
      const currentGoals = prev[key];
      if (checked) {
        return { ...prev, [key]: [...currentGoals, value] };
      } else {
        return { ...prev, [key]: currentGoals.filter(goal => goal !== value) };
      }
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof onSubmit === 'function') {
      onSubmit(formData);
    }
    setFormSubmitted(true);
    setTimeout(() => {
        onClose();
    }, 2000);
  };

  if (formSubmitted) {
    return (
        <div className="bg-white rounded-xl shadow-2xl p-6 sm:p-8 lg:p-12 w-full max-w-2xl text-center">
            <h2 className="text-2xl font-bold text-green-600 mb-4">Thank You!</h2>
            <p className="text-gray-700">The new lead has been successfully added.</p>
        </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-2xl p-6 sm:p-8 lg:p-12 w-full max-w-4xl border-t-8 border-blue-600 max-h-[90vh] overflow-y-auto relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
        <header className="text-center mb-8">
            <h1 className="text-3xl font-extrabold text-gray-900">New Client Project Intake</h1>
            <p className="mt-3 text-lg text-gray-600">Enter the details for a new potential client project.</p>
        </header>

        <form id="intake-form" onSubmit={handleSubmit}>
            {/* Contact Information */}
            <fieldset className="mb-8">
                <legend className="text-2xl font-bold text-blue-700 mb-4 border-b-2 border-blue-200 pb-2 w-full">Contact Information</legend>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label htmlFor="fullName" className="block text-gray-700 font-medium mb-2">Full Name*</label>
                        <input type="text" id="fullName" name="fullName" value={formData.fullName} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required />
                    </div>
                    <div>
                        <label htmlFor="companyName" className="block text-gray-700 font-medium mb-2">Company Name</label>
                        <input type="text" id="companyName" name="companyName" value={formData.companyName} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                    </div>
                    <div>
                        <label htmlFor="email" className="block text-gray-700 font-medium mb-2">Email Address*</label>
                        <input type="email" id="email" name="email" value={formData.email} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required />
                    </div>
                    <div>
                        <label htmlFor="phone" className="block text-gray-700 font-medium mb-2">Phone Number</label>
                        <input type="tel" id="phone" name="phone" value={formData.phone} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                    </div>
                </div>
            </fieldset>

            {/* Business Details */}
            <fieldset className="mb-8">
                <legend className="text-2xl font-bold text-blue-700 mb-4 border-b-2 border-blue-200 pb-2 w-full">About The Business</legend>
                <div className="space-y-6">
                    <div>
                        <label htmlFor="businessDescription" className="block text-gray-700 font-medium mb-2">Business Description*</label>
                        <textarea id="businessDescription" name="businessDescription" value={formData.businessDescription} onChange={handleChange} rows={4} className="w-full px-4 py-2 border border-gray-300 rounded-lg resize-none" required></textarea>
                    </div>
                     <div>
                        <label htmlFor="productsServices" className="block text-gray-700 font-medium mb-2">Primary products or services*</label>
                        <textarea id="productsServices" name="productsServices" value={formData.productsServices} onChange={handleChange} rows={3} className="w-full px-4 py-2 border border-gray-300 rounded-lg resize-none" required></textarea>
                    </div>
                    <div>
                        <label htmlFor="targetAudience" className="block text-gray-700 font-medium mb-2">Target audience*</label>
                        <textarea id="targetAudience" name="targetAudience" value={formData.targetAudience} onChange={handleChange} rows={3} className="w-full px-4 py-2 border border-gray-300 rounded-lg resize-none" required></textarea>
                    </div>
                     <div>
                        <label htmlFor="competitors" className="block text-gray-700 font-medium mb-2">Main competitors</label>
                        <textarea id="competitors" name="competitors" value={formData.competitors} onChange={handleChange} rows={3} className="w-full px-4 py-2 border border-gray-300 rounded-lg resize-none"></textarea>
                    </div>
                </div>
            </fieldset>
            
            {/* Project Details */}
             <fieldset className="mb-8">
                <legend className="text-2xl font-bold text-blue-700 mb-4 border-b-2 border-blue-200 pb-2 w-full">Project Details</legend>
                 <div className="space-y-6">
                    <div>
                        <label htmlFor="currentUrl" className="block text-gray-700 font-medium mb-2">Current Website URL</label>
                        <input type="url" id="currentUrl" name="currentUrl" value={formData.currentUrl} onChange={handleChange} placeholder="https://www.example.com" className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                    </div>
                    <div>
                        <label className="block text-gray-700 font-medium mb-2">Primary website goals?*</label>
                        <div className="space-y-2 mt-2">
                           <div className="flex items-center"><input type="checkbox" id="goalLeads" name="websiteGoals" value="Generate Leads" onChange={handleCheckboxChange} className="h-4 w-4" /><label htmlFor="goalLeads" className="ml-3">Generate Leads</label></div>
                           <div className="flex items-center"><input type="checkbox" id="goalSales" name="websiteGoals" value="Sell Products (E-commerce)" onChange={handleCheckboxChange} className="h-4 w-4" /><label htmlFor="goalSales" className="ml-3">Sell Products (E-commerce)</label></div>
                           <div className="flex items-center"><input type="checkbox" id="goalInfo" name="websiteGoals" value="Provide Information / Portfolio" onChange={handleCheckboxChange} className="h-4 w-4" /><label htmlFor="goalInfo" className="ml-3">Provide Information / Portfolio</label></div>
                           <div className="flex items-center"><input type="checkbox" id="goalCommunity" name="websiteGoals" value="Build a Community / Membership" onChange={handleCheckboxChange} className="h-4 w-4" /><label htmlFor="goalCommunity" className="ml-3">Build a Community / Membership</label></div>
                        </div>
                    </div>
                    <div>
                        <label className="block text-gray-700 font-medium mb-2">Main marketing goals?</label>
                        <div className="space-y-2 mt-2">
                           <div className="flex items-center"><input type="checkbox" id="marketingAwareness" name="marketingGoals" value="Increase Brand Awareness" onChange={handleCheckboxChange} className="h-4 w-4" /><label htmlFor="marketingAwareness" className="ml-3">Increase Brand Awareness</label></div>
                           <div className="flex items-center"><input type="checkbox" id="marketingTraffic" name="marketingGoals" value="Drive Traffic to Website" onChange={handleCheckboxChange} className="h-4 w-4" /><label htmlFor="marketingTraffic" className="ml-3">Drive Traffic to Website</label></div>
                           <div className="flex items-center"><input type="checkbox" id="marketingLeads" name="marketingGoals" value="Generate Leads or Sales" onChange={handleCheckboxChange} className="h-4 w-4" /><label htmlFor="marketingLeads" className="ml-3">Generate Leads or Sales</label></div>
                           <div className="flex items-center"><input type="checkbox" id="marketingSocial" name="marketingGoals" value="Grow Social Media Following" onChange={handleCheckboxChange} className="h-4 w-4" /><label htmlFor="marketingSocial" className="ml-3">Grow Social Media Following</label></div>
                           <div className="flex items-center"><input type="checkbox" id="marketingSeo" name="marketingGoals" value="Improve Search Engine Ranking (SEO)" onChange={handleCheckboxChange} className="h-4 w-4" /><label htmlFor="marketingSeo" className="ml-3">Improve Search Engine Ranking (SEO)</label></div>
                        </div>
                    </div>
                    <div>
                        <label htmlFor="budget" className="block text-gray-700 font-medium mb-2">Estimated monthly marketing budget?*</label>
                        <select id="budget" name="budget" value={formData.budget} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white" required>
                            <option value="" disabled>Please select a range</option>
                            <option value="< $500 / month">&lt; $500 / month</option>
                            <option value="$500 - $1,500 / month">$500 - $1,500 / month</option>
                            <option value="$1,500 - $3,000 / month">$1,500 - $3,000 / month</option>
                            <option value="$3,000 - $5,000 / month">$3,000 - $5,000 / month</option>
                            <option value="> $5,000 / month">&gt; $5,000 / month</option>
                        </select>
                    </div>
                 </div>
            </fieldset>

            {/* Final Details */}
            <fieldset>
                <legend className="text-2xl font-bold text-blue-700 mb-4 border-b-2 border-blue-200 pb-2 w-full">Final Details</legend>
                <div className="space-y-6">
                    <div>
                        <label htmlFor="deadline" className="block text-gray-700 font-medium mb-2">Desired project completion date?</label>
                        <input type="date" id="deadline" name="deadline" value={formData.deadline} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                    </div>
                    <div>
                        <label htmlFor="additionalInfo" className="block text-gray-700 font-medium mb-2">Additional information</label>
                        <textarea id="additionalInfo" name="additionalInfo" value={formData.additionalInfo} onChange={handleChange} rows={5} className="w-full px-4 py-2 border border-gray-300 rounded-lg resize-none"></textarea>
                    </div>
                </div>
            </fieldset>

            <div className="mt-10 text-center">
                <button type="submit" className="w-full sm:w-auto bg-blue-600 text-white font-bold py-3 px-12 rounded-lg hover:bg-blue-700 transition duration-200 shadow-lg text-lg">
                    Add New Lead
                </button>
            </div>
        </form>
    </div>
  );
};

export default ClientIntakeForm;