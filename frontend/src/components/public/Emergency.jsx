import React, { useState, useEffect } from 'react';
import { publicAPI } from '../../services/api';
import {
  AlertTriangle,
  MapPin,
  Phone,
  Info,
  HelpCircle,
  Building2,
  Users,
} from 'lucide-react';

const Emergency = () => {
  const [shelters, setShelters] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [guidelines, setGuidelines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('shelters');
  const [selectedState, setSelectedState] = useState(null);
  const [selectedDistrict, setSelectedDistrict] = useState(null);

  useEffect(() => {
    loadEmergencyData();
  }, [selectedState, selectedDistrict]);

  const loadEmergencyData = async () => {
    try {
      setLoading(true);
      const [sheltersRes, contactsRes, guidelinesRes] = await Promise.all([
        publicAPI.getShelters(selectedState, selectedDistrict),
        publicAPI.getContacts(),
        publicAPI.getSafetyGuidelines(),
      ]);
      setShelters(sheltersRes.data);
      setContacts(contactsRes.data);
      setGuidelines(guidelinesRes.data);
    } catch (error) {
      console.error('Error loading emergency data:', error);
    } finally {
      setLoading(false);
    }
  };

  const states = [...new Set(shelters.map((s) => s.state))].filter(Boolean);
  const districts = selectedState
    ? [...new Set(shelters.filter((s) => s.state === selectedState).map((s) => s.district))].filter(Boolean)
    : [];

  if (loading) {
    return <div style={styles.loading}>Loading emergency information...</div>;
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>
          <AlertTriangle size={32} color="#ef4444" />
          Emergency Information
        </h1>
        <p style={styles.subtitle}>
          Critical resources and safety information during flood events
        </p>
      </div>

      {/* Tabs */}
      <div style={styles.tabsContainer}>
        <div style={styles.tabs}>
          <button
            onClick={() => setActiveTab('shelters')}
            style={{
              ...styles.tab,
              ...(activeTab === 'shelters' ? styles.tabActive : {}),
            }}
          >
            <Building2 size={18} />
            Shelters & Evacuation
          </button>
          <button
            onClick={() => setActiveTab('contacts')}
            style={{
              ...styles.tab,
              ...(activeTab === 'contacts' ? styles.tabActive : {}),
            }}
          >
            <Phone size={18} />
            Emergency Contacts
          </button>
          <button
            onClick={() => setActiveTab('guidelines')}
            style={{
              ...styles.tab,
              ...(activeTab === 'guidelines' ? styles.tabActive : {}),
            }}
          >
            <HelpCircle size={18} />
            Safety Guidelines
          </button>
        </div>
      </div>

      {/* Shelters Tab */}
      {activeTab === 'shelters' && (
        <div style={styles.tabContent}>
          <div style={styles.filterSection}>
            <div style={styles.filterGroup}>
              <label style={styles.filterLabel}>State</label>
              <select
                value={selectedState || ''}
                onChange={(e) => {
                  setSelectedState(e.target.value || null);
                  setSelectedDistrict(null);
                }}
                style={styles.select}
              >
                <option value="">All States</option>
                {states.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </div>

            {selectedState && (
              <div style={styles.filterGroup}>
                <label style={styles.filterLabel}>District</label>
                <select
                  value={selectedDistrict || ''}
                  onChange={(e) => setSelectedDistrict(e.target.value || null)}
                  style={styles.select}
                >
                  <option value="">All Districts</option>
                  {districts.map((district) => (
                    <option key={district} value={district}>
                      {district}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {shelters.length === 0 ? (
            <div style={styles.noData}>No shelters found for selected filters</div>
          ) : (
            <div style={styles.sheltersList}>
              {shelters.map((shelter) => (
                <div key={shelter.id} style={styles.shelterCard}>
                  <div style={styles.shelterHeader}>
                    <h3 style={styles.shelterName}>{shelter.name}</h3>
                    <span style={styles.shelterType}>{shelter.shelter_type}</span>
                  </div>

                  <div style={styles.shelterDetails}>
                    <div style={styles.detailRow}>
                      <MapPin size={16} color="#2563eb" />
                      <div style={styles.detailText}>
                        <span style={styles.detailLabel}>Address</span>
                        <span style={styles.detailValue}>{shelter.address}</span>
                      </div>
                    </div>

                    <div style={styles.detailRow}>
                      <Users size={16} color="#2563eb" />
                      <div style={styles.detailText}>
                        <span style={styles.detailLabel}>Capacity</span>
                        <span style={styles.detailValue}>
                          {shelter.capacity} people
                          {shelter.current_occupancy && ` (${shelter.current_occupancy} current)`}
                        </span>
                      </div>
                    </div>

                    <div style={styles.detailRow}>
                      <Phone size={16} color="#2563eb" />
                      <div style={styles.detailText}>
                        <span style={styles.detailLabel}>Contact</span>
                        <a href={`tel:${shelter.contact_number}`} style={styles.phoneLink}>
                          {shelter.contact_number}
                        </a>
                      </div>
                    </div>

                    {shelter.facilities && (
                      <div style={styles.facilitiesSection}>
                        <span style={styles.detailLabel}>Facilities</span>
                        <div style={styles.facilitiesList}>
                          {shelter.facilities.map((facility, i) => (
                            <span key={i} style={styles.facilityTag}>
                              {facility}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Contacts Tab */}
      {activeTab === 'contacts' && (
        <div style={styles.tabContent}>
          {contacts.length === 0 ? (
            <div style={styles.noData}>No emergency contacts available</div>
          ) : (
            <div style={styles.contactsList}>
              {contacts.map((contact) => (
                <div key={contact.id} style={styles.contactCard}>
                  <div style={styles.contactHeader}>
                    <h3 style={styles.contactName}>{contact.name}</h3>
                    <span style={styles.contactDepartment}>{contact.department}</span>
                  </div>

                  <div style={styles.contactContent}>
                    {contact.phone && (
                      <div style={styles.contactItem}>
                        <Phone size={18} color="#ef4444" />
                        <div>
                          <span style={styles.contactItemLabel}>Phone</span>
                          <a href={`tel:${contact.phone}`} style={styles.contactLink}>
                            {contact.phone}
                          </a>
                        </div>
                      </div>
                    )}

                    {contact.email && (
                      <div style={styles.contactItem}>
                        <AlertTriangle size={18} color="#ef4444" />
                        <div>
                          <span style={styles.contactItemLabel}>Email</span>
                          <a href={`mailto:${contact.email}`} style={styles.contactLink}>
                            {contact.email}
                          </a>
                        </div>
                      </div>
                    )}

                    {contact.website && (
                      <div style={styles.contactItem}>
                        <Info size={18} color="#ef4444" />
                        <div>
                          <span style={styles.contactItemLabel}>Website</span>
                          <a
                            href={contact.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={styles.contactLink}
                          >
                            {contact.website}
                          </a>
                        </div>
                      </div>
                    )}

                    {contact.description && (
                      <p style={styles.contactDescription}>{contact.description}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Guidelines Tab */}
      {activeTab === 'guidelines' && (
        <div style={styles.tabContent}>
          {guidelines.length === 0 ? (
            <div style={styles.noData}>No safety guidelines available</div>
          ) : (
            <div style={styles.guidelinesList}>
              {guidelines.map((guideline, index) => (
                <div key={guideline.id} style={styles.guidelineCard}>
                  <div style={styles.guidelineHeader}>
                    <span style={styles.guidelineNumber}>{index + 1}</span>
                    <h3 style={styles.guidelineTitle}>{guideline.title}</h3>
                    <span style={styles.guidelineCategory}>{guideline.category}</span>
                  </div>

                  <p style={styles.guidelineDescription}>{guideline.description}</p>

                  {guideline.steps && guideline.steps.length > 0 && (
                    <ol style={styles.stepsList}>
                      {guideline.steps.map((step, i) => (
                        <li key={i} style={styles.step}>
                          {step}
                        </li>
                      ))}
                    </ol>
                  )}

                  {guideline.tips && guideline.tips.length > 0 && (
                    <div style={styles.tipsSection}>
                      <span style={styles.tipsTitle}>💡 Tips</span>
                      <ul style={styles.tipsList}>
                        {guideline.tips.map((tip, i) => (
                          <li key={i} style={styles.tip}>
                            {tip}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '2rem 1rem',
  },
  header: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    marginBottom: '3rem',
  },
  title: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    fontSize: '2.5rem',
    fontWeight: '700',
    margin: '0 0 0.5rem 0',
    color: '#1e293b',
    justifyContent: 'center',
  },
  subtitle: {
    fontSize: '1.125rem',
    color: '#64748b',
    margin: 0,
  },
  tabsContainer: {
    marginBottom: '2rem',
  },
  tabs: {
    display: 'flex',
    gap: '1rem',
    borderBottom: '2px solid #e2e8f0',
    overflowX: 'auto',
  },
  tab: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '1rem 1.5rem',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '3px solid transparent',
    color: '#64748b',
    fontWeight: '600',
    fontSize: '1rem',
    cursor: 'pointer',
    transition: 'all 0.2s',
    whiteSpace: 'nowrap',
  },
  tabActive: {
    color: '#ef4444',
    borderBottomColor: '#ef4444',
  },
  tabContent: {
    animation: 'fadeIn 0.3s ease',
  },
  filterSection: {
    display: 'flex',
    gap: '1rem',
    marginBottom: '2rem',
    backgroundColor: '#f8fafc',
    padding: '1.5rem',
    borderRadius: '8px',
  },
  filterGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    minWidth: '200px',
  },
  filterLabel: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#334155',
  },
  select: {
    padding: '0.75rem',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    fontSize: '1rem',
    backgroundColor: 'white',
  },
  noData: {
    textAlign: 'center',
    padding: '3rem 2rem',
    color: '#94a3b8',
  },
  sheltersList: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
    gap: '1.5rem',
  },
  shelterCard: {
    backgroundColor: 'white',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '1.5rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
    transition: 'all 0.2s',
  },
  shelterHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '1rem',
    paddingBottom: '1rem',
    borderBottom: '1px solid #e2e8f0',
  },
  shelterName: {
    fontSize: '1.125rem',
    fontWeight: '700',
    margin: 0,
    color: '#1e293b',
  },
  shelterType: {
    padding: '0.25rem 0.75rem',
    backgroundColor: '#dbeafe',
    color: '#0c4a6e',
    borderRadius: '4px',
    fontSize: '0.75rem',
    fontWeight: '600',
  },
  shelterDetails: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  detailRow: {
    display: 'flex',
    gap: '1rem',
  },
  detailText: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  detailLabel: {
    fontSize: '0.75rem',
    color: '#64748b',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  detailValue: {
    fontSize: '0.95rem',
    color: '#334155',
    fontWeight: '600',
  },
  phoneLink: {
    fontSize: '0.95rem',
    color: '#ef4444',
    fontWeight: '600',
    textDecoration: 'none',
  },
  facilitiesSection: {
    marginTop: '1rem',
    paddingTop: '1rem',
    borderTop: '1px solid #e2e8f0',
  },
  facilitiesList: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
    marginTop: '0.5rem',
  },
  facilityTag: {
    padding: '0.25rem 0.75rem',
    backgroundColor: '#f0fdf4',
    color: '#15803d',
    borderRadius: '4px',
    fontSize: '0.75rem',
    fontWeight: '600',
  },
  contactsList: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '1.5rem',
  },
  contactCard: {
    backgroundColor: 'white',
    border: '2px solid #fee2e2',
    borderRadius: '8px',
    padding: '1.5rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  },
  contactHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '1.5rem',
    paddingBottom: '1rem',
    borderBottom: '1px solid #fee2e2',
  },
  contactName: {
    fontSize: '1.125rem',
    fontWeight: '700',
    margin: 0,
    color: '#1e293b',
  },
  contactDepartment: {
    padding: '0.25rem 0.75rem',
    backgroundColor: '#fee2e2',
    color: '#991b1b',
    borderRadius: '4px',
    fontSize: '0.75rem',
    fontWeight: '600',
  },
  contactContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  contactItem: {
    display: 'flex',
    gap: '1rem',
  },
  contactItemLabel: {
    fontSize: '0.75rem',
    color: '#64748b',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  contactLink: {
    fontSize: '0.95rem',
    color: '#ef4444',
    fontWeight: '600',
    textDecoration: 'none',
  },
  contactDescription: {
    fontSize: '0.875rem',
    color: '#475569',
    margin: '1rem 0 0 0',
    lineHeight: '1.5',
  },
  guidelinesList: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))',
    gap: '1.5rem',
  },
  guidelineCard: {
    backgroundColor: 'white',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '1.5rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  },
  guidelineHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '1rem',
    marginBottom: '1rem',
    paddingBottom: '1rem',
    borderBottom: '2px solid #e2e8f0',
  },
  guidelineNumber: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '40px',
    height: '40px',
    backgroundColor: '#dbeafe',
    color: '#0c4a6e',
    borderRadius: '50%',
    fontSize: '1.125rem',
    fontWeight: '700',
    flexShrink: 0,
  },
  guidelineTitle: {
    fontSize: '1.125rem',
    fontWeight: '700',
    margin: 0,
    color: '#1e293b',
  },
  guidelineCategory: {
    marginLeft: 'auto',
    padding: '0.25rem 0.75rem',
    backgroundColor: '#fef3c7',
    color: '#92400e',
    borderRadius: '4px',
    fontSize: '0.75rem',
    fontWeight: '600',
    whiteSpace: 'nowrap',
  },
  guidelineDescription: {
    fontSize: '0.95rem',
    color: '#475569',
    lineHeight: '1.6',
    margin: '0 0 1rem 0',
  },
  stepsList: {
    paddingLeft: '1.5rem',
    margin: '1rem 0',
    color: '#334155',
  },
  step: {
    marginBottom: '0.5rem',
    lineHeight: '1.6',
  },
  tipsSection: {
    marginTop: '1rem',
    padding: '1rem',
    backgroundColor: '#f0fdf4',
    borderRadius: '6px',
    border: '1px solid #bbf7d0',
  },
  tipsTitle: {
    fontWeight: '700',
    color: '#15803d',
  },
  tipsList: {
    paddingLeft: '1.5rem',
    margin: '0.5rem 0 0 0',
    color: '#15803d',
  },
  tip: {
    marginBottom: '0.25rem',
    fontSize: '0.875rem',
  },
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    color: '#64748b',
  },
};

export default Emergency;
