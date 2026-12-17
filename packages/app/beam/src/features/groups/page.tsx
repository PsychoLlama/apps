import { BeamFrame } from '../../layout/beam-frame';
import { GroupList } from './group-list';

/**
 * Beam home at `/`: the groups this device holds. A device with none is
 * given one and sent to it.
 */
export const GroupsPage = () => (
  <BeamFrame>
    <GroupList />
  </BeamFrame>
);
