/*
 * SonarQube
 * Copyright (C) 2009-2025 SonarSource Sàrl
 * mailto:info AT sonarsource DOT com
 *
 * This program is free software; you can redistribute it and/or
 * modify it under the terms of the GNU Lesser General Public
 * License as published by the Free Software Foundation; either
 * version 3 of the License, or (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the GNU
 * Lesser General Public License for more details.
 *
 * You should have received a copy of the GNU Lesser General Public License
 * along with this program; if not, write to the Free Software Foundation,
 * Inc., 51 Franklin Street, Fifth Floor, Boston, MA  02110-1301, USA.
 */

import { sharedMessages } from '~shared/l10n/messages/index';
import administrationMessages from './messages/administration.json' with { type: 'json' };
import billingMessages from './messages/billing.json' with { type: 'json' };
import dictionaryMessages from './messages/dictionary.json' with { type: 'json' };
import measuresMessages from './messages/measures.json' with { type: 'json' };
import onboardingMessages from './messages/onboarding.json' with { type: 'json' };
import portfoliosMessages from './messages/portfolios.json' with { type: 'json' };
import projectsMessages from './messages/projects.json' with { type: 'json' };
import qualityMessages from './messages/quality.json' with { type: 'json' };
import securityMessages from './messages/security.json' with { type: 'json' };
import serverSharedMessages from './messages/shared.json' with { type: 'json' };

export function createDefaultMessages(addonMessages: Record<string, string> = {}) {
  return {
    ...sharedMessages,
    ...addonMessages,
    ...serverSharedMessages,
    ...dictionaryMessages,
    ...billingMessages,
    ...onboardingMessages,
    ...administrationMessages,
    ...projectsMessages,
    ...qualityMessages,
    ...securityMessages,
    ...measuresMessages,
    ...portfoliosMessages,
  };
}

export const defaultMessages = createDefaultMessages();
