import type { Listing } from '#gallery';
import { TabNavLink, TabNavRoot, type TabNavRootProps } from './tab-nav';

const Demo = (props: Partial<TabNavRootProps>) => (
  <TabNavRoot aria-label="Demo navigation" {...props} testId="tab-nav">
    {/* Inert hash hrefs: these demo tabs aren't real routes. */}
    <TabNavLink href="#" active testId="tab-nav-home">
      Home
    </TabNavLink>
    <TabNavLink href="#" active={false} testId="tab-nav-projects">
      Projects
    </TabNavLink>
    <TabNavLink href="#" active={false} testId="tab-nav-team">
      Team
    </TabNavLink>
  </TabNavRoot>
);

/**
 * Gallery listing for `TabNav`. Enumerates the component across its visual
 * axes.
 */
export default {
  title: 'TabNav',
  group: 'navigation',
  render: (props) => <Demo {...props} />,
  sections: [
    {
      title: 'Color',
      columns: [
        { title: 'Accent', props: { color: 'accent' } },
        { title: 'Neutral', props: { color: 'neutral' } },
      ],
    },
    {
      title: 'High contrast',
      columns: [
        { title: 'Accent', props: { color: 'accent', highContrast: true } },
        { title: 'Neutral', props: { color: 'neutral', highContrast: true } },
      ],
    },
  ],
} satisfies Listing<TabNavRootProps>;
