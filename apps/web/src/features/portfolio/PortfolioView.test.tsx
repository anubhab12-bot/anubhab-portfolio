import type { PublicPortfolioPayloadDto } from '@portfolio/shared-types';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PortfolioView } from './PortfolioView';

const baseSettings = {
  siteTitle: 'Anubhab Nandi — Portfolio',
  metaDescription: 'Portfolio description',
  canonicalBaseUrl: null,
  ogImage: null,
  accentTheme: 'cyan' as const,
  sections: [
    { key: 'hero' as const, label: 'Hero', visible: true, sortOrder: 0 },
    { key: 'about' as const, label: 'About', visible: true, sortOrder: 1 },
    { key: 'skills' as const, label: 'Skills', visible: true, sortOrder: 2 },
    { key: 'projects' as const, label: 'Projects', visible: true, sortOrder: 3 },
    { key: 'education' as const, label: 'Education', visible: true, sortOrder: 4 },
  ],
  footerText: '© Anubhab Nandi',
  contactFormEnabled: false,
};

describe('PortfolioView', () => {
  it('renders empty state gracefully when nothing is published yet', () => {
    const payload: PublicPortfolioPayloadDto = {
      profile: null,
      siteSettings: baseSettings,
      experiences: [],
      skills: [],
      projects: [],
      education: [],
      certifications: [],
      generatedAt: new Date().toISOString(),
    };

    render(
      <MemoryRouter>
        <PortfolioView data={payload} />
      </MemoryRouter>,
    );

    expect(screen.getByText(/being prepared by the owner/i)).toBeInTheDocument();
    expect(screen.queryByText(/Academic Background/i)).not.toBeInTheDocument();
  });

  it('renders published profile, skills, and projects dynamically and hides empty sections', () => {
    const payload: PublicPortfolioPayloadDto = {
      profile: {
        fullName: 'Anubhab Nandi',
        displayName: 'Anubhab',
        headline: 'Full Stack Developer',
        professionalSummary: 'Building reliable web platforms.',
        location: 'Kolkata, India',
        email: null,
        phone: null,
        availabilityText: null,
        profilePhoto: null,
        heroImage: null,
        hasResume: false,
        resumeUrl: null,
        socialLinks: [],
        engineeringInterests: [],
      },
      siteSettings: baseSettings,
      experiences: [],
      skills: [
        {
          id: 's1',
          name: 'NestJS',
          category: 'Backend',
          proficiencyLabel: 'Hands-on',
          sortOrder: 0,
        },
      ],
      projects: [
        {
          id: 'p1',
          title: 'SelfAiSeven',
          slug: 'selfaiseven',
          shortDescription: 'AI web app',
          fullDescription: 'Full details',
          technologies: ['React', 'NestJS'],
          liveUrl: 'https://selfaiseven.in/',
          gallery: [],
          highlights: [],
          metrics: [],
          featured: true,
          sortOrder: 0,
        },
      ],
      education: [],
      certifications: [],
      generatedAt: new Date().toISOString(),
    };

    render(
      <MemoryRouter>
        <PortfolioView data={payload} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Anubhab Nandi' })).toBeInTheDocument();
    expect(screen.getAllByText('NestJS').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Hands-on')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'SelfAiSeven' })).toBeInTheDocument();
    expect(screen.queryByText(/Download Resume/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Academic Background/i)).not.toBeInTheDocument();
  });
});
