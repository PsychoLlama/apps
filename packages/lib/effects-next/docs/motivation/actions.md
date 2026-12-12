# Actions

An action is something a user does to a [resource](./ownership.md), such as muting a microphone.

## Problems

- An action sits at the end of a chain. Muting needs a track, which needs a stream, which needs a device request to have been granted.
- An action that keeps its own reference goes stale. The microphone changes and the mute button still points at the old one.

## Goals

- An action acts on the same resource the rest of the application sees at the moment it runs.
- An action can be obtained before its resources are ready. Whether they resolve at once is not the caller's concern.
