import { createEffect, Show } from 'solid-js';
import { useParams } from '@solidjs/router';
import { useAction, useValue } from '@lib/effects/solid';
import { Container } from '@lib/ui';
import { BeamFrame } from '../../layout/beam-frame';
import { $groups, groupLabel } from '../groups/groups';
import { GroupMissing } from '../groups/group-missing';
import { GroupSettings } from './group-settings';
import { $viewGroup } from '../feed/feed';

/**
 * A group's settings at `/group/:id/settings`. Served from one
 * prerendered shell for every id, like the group itself.
 */
export const GroupSettingsPage = () => {
  const params = useParams<{ id: string }>();
  const groups = useValue($groups);
  const [viewGroup] = useAction($viewGroup);

  // The group's devices come with its feed.
  createEffect(
    () => params.id,
    (id) => {
      viewGroup(id);
      return () => viewGroup(null);
    },
  );

  /** This group, once this device's database has listed it. */
  const group = () => groups().list.find((it) => it.id === params.id);

  const trail = () => {
    const known = group();
    if (!known) return [{ label: 'Settings' }];

    return [
      { label: groupLabel(known), href: `/group/${known.id}` },
      { label: 'Settings' },
    ];
  };

  return (
    <BeamFrame trail={trail()}>
      <Show
        when={group()}
        fallback={
          <Show when={groups().loaded}>
            <GroupMissing />
          </Show>
        }
      >
        {(known) => (
          <Container as="div" size={2}>
            <GroupSettings group={known()} />
          </Container>
        )}
      </Show>
    </BeamFrame>
  );
};
