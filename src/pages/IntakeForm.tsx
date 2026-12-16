import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, UserPlus, AlertCircle, CheckCircle2 } from 'lucide-react';
import { addClient } from '../store';
import { Client } from '../types';

export function IntakeForm() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const formData = new FormData(e.currentTarget);
    const newClient: Client = {
      id: `C-${Math.floor(Math.random() * 90000) + 10000}`,
      firstName: formData.get('firstName') as string,
      lastName: formData.get('lastName') as string,
      ssnLast4: formData.get('ssnLast4') as string,
      dob: formData.get('dob') as string,
      email: formData.get('email') as string,
      phone: formData.get('phone') as string,
      address: formData.get('address') as string,
      city: formData.get('city') as string,
      state: formData.get('state') as string,
      zip: formData.get('zip') as string,
      householdSize: parseInt(formData.get('householdSize') as string, 10),
      annualIncome: parseFloat(formData.get('annualIncome') as string),
      program: (formData.get('program') as string) || 'HUD Section 8',
      status: 'pending',
      createdAt: new Date().toISOString(),
      ticStatus: 'pending',
      w9Status: 'submitted',
      documents: [
        {
          id: `d-${Date.now()}`,
          type: 'TIC',
          name: 'Tenant Income Certification (TIC)',
          status: 'pending',
          uploadedAt: new Date().toISOString().split('T')[0],
          notes: 'Generated during digital intake submission'
        }
      ]
    };

    // Simulate save
    setTimeout(() => {
      addClient(newClient);
      setIsSubmitting(false);
      setSuccess(true);
      setTimeout(() => navigate('/clients'), 1500);
    }, 1000);
  };

  if (success) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center max-w-2xl mx-auto mt-12">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-8 h-8 text-green-600" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Application Submitted</h2>
        <p className="text-slate-600">The intake application has been successfully created. Redirecting to client roster...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center">
          <UserPlus className="w-6 h-6 mr-2 text-blue-600" />
          New Client Intake
        </h1>
        <p className="text-slate-500 mt-1">Enter applicant details to begin the certification process.</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="bg-blue-50/50 p-4 border-b border-slate-200 flex items-start space-x-3">
          <ShieldCheck className="w-5 h-5 text-blue-600 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-blue-900">Data Security Notice</h3>
            <p className="text-sm text-blue-700/80 mt-1">
              Information collected here is securely stored and transmitted for HUD and SAM.gov verification purposes only. Ensure accuracy to prevent certification delays.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-8">
          <div className="space-y-8">
            
            {/* Personal Information */}
            <section>
              <h3 className="text-lg font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">Personal Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">First Name</label>
                  <input required name="firstName" type="text" className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow" placeholder="Legal first name" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Last Name</label>
                  <input required name="lastName" type="text" className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow" placeholder="Legal last name" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">SSN (Last 4 digits)</label>
                  <input required name="ssnLast4" type="text" maxLength={4} pattern="[0-9]{4}" className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow" placeholder="XXXX" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth</label>
                  <input required name="dob" type="date" className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow" />
                </div>
              </div>
            </section>

            {/* Contact Information */}
            <section>
              <h3 className="text-lg font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">Contact Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
                  <input required name="email" type="email" className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow" placeholder="applicant@example.com" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
                  <input required name="phone" type="tel" className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow" placeholder="(555) 000-0000" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Street Address</label>
                  <input required name="address" type="text" className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow" placeholder="123 Main St, Apt 4B" />
                </div>
                <div className="md:col-span-2 grid grid-cols-3 gap-4">
                  <div className="col-span-1">
                    <label className="block text-sm font-medium text-slate-700 mb-1">City</label>
                    <input required name="city" type="text" className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow" />
                  </div>
                  <div className="col-span-1">
                    <label className="block text-sm font-medium text-slate-700 mb-1">State</label>
                    <select required name="state" className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow">
                      <option value="">Select State</option>
                      <option value="CA">California</option>
                      <option value="TX">Texas</option>
                      <option value="NY">New York</option>
                      <option value="FL">Florida</option>
                      <option value="GA">Georgia</option>
                      <option value="IL">Illinois</option>
                      {/* Truncated for prototype */}
                    </select>
                  </div>
                  <div className="col-span-1">
                    <label className="block text-sm font-medium text-slate-700 mb-1">ZIP Code</label>
                    <input required name="zip" type="text" pattern="[0-9]{5}" className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow" />
                  </div>
                </div>
              </div>
            </section>

            {/* Assistance Qualification Data */}
            <section>
              <h3 className="text-lg font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100 flex items-center">
                Program & Financial Data
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-4 rounded-lg border border-slate-200">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Target Assistance Program</label>
                  <select required name="program" defaultValue="HUD Section 8" className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow">
                    <option value="HUD Section 8">HUD Section 8 Housing Choice Voucher</option>
                    <option value="LIHTC">LIHTC (Low-Income Housing Tax Credit)</option>
                    <option value="HOPWA Housing Assistance">HOPWA Housing Assistance</option>
                    <option value="Emergency Housing Voucher (EHV)">Emergency Housing Voucher (EHV)</option>
                    <option value="HOME Investment Partnerships">HOME Investment Partnerships Program</option>
                    <option value="RAD Rental Assistance">RAD (Rental Assistance Demonstration)</option>
                    <option value="Lifeline Benefit">Lifeline / Affordable Connectivity Program</option>
                    <option value="CDBG Housing Support">Community Development Block Grant (CDBG)</option>
                  </select>
                  <p className="text-xs text-slate-500 mt-1">Select the regulatory subsidy or housing assistance program for this intake.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Household Size</label>
                  <input required name="householdSize" type="number" min="1" max="20" className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow" />
                  <p className="text-xs text-slate-500 mt-1">Total individuals living in residence.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Total Annual Household Income ($)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-slate-400 font-medium">$</span>
                    <input required name="annualIncome" type="number" min="0" step="0.01" className="w-full rounded-md border border-slate-300 pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow" placeholder="0.00" />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Pre-tax income from all sources.</p>
                </div>
              </div>
            </section>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200 flex justify-end space-x-4">
            <button type="button" onClick={() => navigate('/')} className="px-5 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="px-6 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center">
              {isSubmitting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </>
              ) : (
                'Submit Application'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
