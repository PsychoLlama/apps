import { useNavigate } from '@solidjs/router';
import { useAction, useValue } from '@lib/effects-next/solid';
import { Button } from '@lib/ui';
import IconPlus from 'virtual:icons/mdi/plus';
import { $createGroup } from '../effects';
import { $groups, nextGroupName } from '../state';

/**
 * Start another group, and land in it. Nothing to fill in: it exists on
 * this device alone until another is connected, and gets a name unlike the
 * others' that can be changed when someone wants it changed.
 */
export const NewGroupButton = () => {
  const navigate = useNavigate();
  const [createGroup, creating] = useAction($createGroup);
  const groups = useValue($groups);

  return (
    <Button
      testId="new-group"
      variant="soft"
      color="neutral"
      disabled={creating()}
      onClick={() =>
        createGroup(nextGroupName(groups().list), (id) =>
          navigate(`/group/${id}`),
        )
      }
    >
      <IconPlus width="18" height="18" aria-hidden="true" />
      New group
    </Button>
  );
};
