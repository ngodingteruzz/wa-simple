const BAILEYS_DOCS = {
  socket: 'https://baileys.wiki/docs/category/socket/',
  configuration: 'https://baileys.wiki/docs/socket/configuration/',
  connecting: 'https://baileys.wiki/docs/socket/connecting/',
  receivingUpdates: 'https://baileys.wiki/docs/socket/receiving-updates',
  handlingMessages: 'https://baileys.wiki/docs/socket/handling-messages/',
  sendingMessages: 'https://baileys.wiki/docs/socket/sending-messages/',
  groups: 'https://baileys.wiki/docs/socket/group-management/',
  privacy: 'https://baileys.wiki/docs/socket/privacy/',
  appState: 'https://baileys.wiki/docs/socket/app-state-updates/',
  business: 'https://baileys.wiki/docs/socket/business-features/',
  broadcastStatus: 'https://baileys.wiki/docs/socket/broadcast-lists/',
  presenceReceipts: 'https://baileys.wiki/docs/socket/presence-receipts/'
};

const action = (name, category, description, params = {}, source = BAILEYS_DOCS.socket) => ({
  name,
  category,
  description,
  params,
  source
});

const BAILEYS_CAPABILITIES = [
  action('account.status', 'account', 'Read backend and WhatsApp socket status.', {}, BAILEYS_DOCS.connecting),
  action('account.onWhatsApp', 'account', 'Check whether phone numbers are registered on WhatsApp.', { phones: 'string[]' }, BAILEYS_DOCS.socket),
  action('account.requestPairingCode', 'account', 'Request pairing code login for a phone number in E.164 format without plus sign.', { phone: 'string', customCode: 'string optional' }, BAILEYS_DOCS.connecting),
  action('account.logout', 'account', 'Logout the linked WhatsApp session.', { message: 'string optional' }, BAILEYS_DOCS.connecting),

  action('message.send', 'messages', 'Send supported Baileys message content: text, media URL, location, contact, poll, reaction, delete, disappearing mode.', {
    to: 'phone or jid',
    type: 'text|image|video|audio|document|sticker|location|contact|poll|reaction|delete|disappearing',
    text: 'string optional',
    url: 'string optional',
    caption: 'string optional',
    mimetype: 'string optional',
    fileName: 'string optional',
    latitude: 'number optional',
    longitude: 'number optional',
    name: 'string optional',
    address: 'string optional',
    contacts: 'object[] optional',
    values: 'string[] optional',
    selectableCount: 'number optional',
    key: 'object optional',
    duration: 'number optional',
    content: 'object optional',
    options: 'object optional',
    verifyUser: 'boolean optional'
  }, BAILEYS_DOCS.sendingMessages),
  action('message.read', 'messages', 'Mark messages as read.', { keys: 'object[]' }, BAILEYS_DOCS.presenceReceipts),
  action('message.receipt', 'messages', 'Send message receipt update.', { jid: 'jid', participant: 'jid optional', messageIds: 'string[]', type: 'read|read-self|hist_sync|peer_msg|sender|inactive|played' }, BAILEYS_DOCS.presenceReceipts),

  action('presence.update', 'presence', 'Send presence update: unavailable, available, composing, recording, paused.', { type: 'string', to: 'phone or jid optional' }, BAILEYS_DOCS.presenceReceipts),
  action('presence.subscribe', 'presence', 'Subscribe to presence updates for a chat.', { jid: 'phone or jid' }, BAILEYS_DOCS.presenceReceipts),

  action('profile.pictureUrl', 'profile', 'Get profile picture URL.', { jid: 'phone or jid', type: 'preview|image optional' }, BAILEYS_DOCS.socket),
  action('profile.fetchStatus', 'profile', 'Fetch WhatsApp bio/status for one or more JIDs.', { jids: 'string[]' }, BAILEYS_DOCS.socket),
  action('profile.fetchDisappearingDuration', 'profile', 'Fetch disappearing message duration for chats.', { jids: 'string[]' }, BAILEYS_DOCS.socket),
  action('profile.updateName', 'profile', 'Update own WhatsApp profile name.', { name: 'string' }, BAILEYS_DOCS.socket),
  action('profile.updateStatus', 'profile', 'Update own WhatsApp profile about/status text.', { status: 'string' }, BAILEYS_DOCS.socket),
  action('profile.updatePicture', 'profile', 'Update profile picture from URL.', { jid: 'jid optional, default self', url: 'string', width: 'number optional', height: 'number optional' }, BAILEYS_DOCS.socket),
  action('profile.removePicture', 'profile', 'Remove profile picture.', { jid: 'jid optional, default self' }, BAILEYS_DOCS.socket),

  action('privacy.fetchSettings', 'privacy', 'Fetch privacy settings.', { force: 'boolean optional' }, BAILEYS_DOCS.privacy),
  action('privacy.fetchBlocklist', 'privacy', 'Fetch blocked contacts.', {}, BAILEYS_DOCS.privacy),
  action('privacy.updateBlockStatus', 'privacy', 'Block or unblock a user.', { jid: 'phone or jid', action: 'block|unblock' }, BAILEYS_DOCS.privacy),
  action('privacy.updateLastSeen', 'privacy', 'Update last seen privacy.', { value: 'all|contacts|contact_blacklist|none' }, BAILEYS_DOCS.privacy),
  action('privacy.updateOnline', 'privacy', 'Update online privacy.', { value: 'all|match_last_seen' }, BAILEYS_DOCS.privacy),
  action('privacy.updateProfilePicture', 'privacy', 'Update profile picture privacy.', { value: 'all|contacts|contact_blacklist|none' }, BAILEYS_DOCS.privacy),
  action('privacy.updateStatus', 'privacy', 'Update status privacy.', { value: 'all|contacts|contact_blacklist|none' }, BAILEYS_DOCS.privacy),
  action('privacy.updateReadReceipts', 'privacy', 'Update read receipts privacy.', { value: 'all|none' }, BAILEYS_DOCS.privacy),
  action('privacy.updateGroupsAdd', 'privacy', 'Update who can add account to groups.', { value: 'all|contacts|contact_blacklist' }, BAILEYS_DOCS.privacy),
  action('privacy.updateCalls', 'privacy', 'Update call privacy.', { value: 'all|known' }, BAILEYS_DOCS.privacy),
  action('privacy.updateMessages', 'privacy', 'Update messages privacy.', { value: 'all|contacts' }, BAILEYS_DOCS.privacy),
  action('privacy.updateLinkPreviews', 'privacy', 'Enable or disable link previews privacy.', { disabled: 'boolean' }, BAILEYS_DOCS.privacy),
  action('privacy.updateDefaultDisappearingMode', 'privacy', 'Set default disappearing mode duration in seconds.', { duration: 'number' }, BAILEYS_DOCS.privacy),

  action('group.list', 'groups', 'Fetch all participating groups.', {}, BAILEYS_DOCS.groups),
  action('group.metadata', 'groups', 'Fetch group metadata.', { jid: 'group jid' }, BAILEYS_DOCS.groups),
  action('group.create', 'groups', 'Create a group.', { subject: 'string', participants: 'phone or jid[]' }, BAILEYS_DOCS.groups),
  action('group.leave', 'groups', 'Leave a group.', { jid: 'group jid' }, BAILEYS_DOCS.groups),
  action('group.updateSubject', 'groups', 'Update group subject.', { jid: 'group jid', subject: 'string' }, BAILEYS_DOCS.groups),
  action('group.updateDescription', 'groups', 'Update group description.', { jid: 'group jid', description: 'string optional' }, BAILEYS_DOCS.groups),
  action('group.participantsUpdate', 'groups', 'Add, remove, promote, or demote group participants.', { jid: 'group jid', participants: 'phone or jid[]', action: 'add|remove|promote|demote' }, BAILEYS_DOCS.groups),
  action('group.requestParticipantsList', 'groups', 'List pending join requests.', { jid: 'group jid' }, BAILEYS_DOCS.groups),
  action('group.requestParticipantsUpdate', 'groups', 'Approve or reject join requests.', { jid: 'group jid', participants: 'phone or jid[]', action: 'approve|reject' }, BAILEYS_DOCS.groups),
  action('group.inviteCode', 'groups', 'Get group invite code.', { jid: 'group jid' }, BAILEYS_DOCS.groups),
  action('group.revokeInvite', 'groups', 'Revoke group invite code.', { jid: 'group jid' }, BAILEYS_DOCS.groups),
  action('group.acceptInvite', 'groups', 'Accept group invite by code.', { code: 'string' }, BAILEYS_DOCS.groups),
  action('group.getInviteInfo', 'groups', 'Get group invite information by code.', { code: 'string' }, BAILEYS_DOCS.groups),
  action('group.toggleEphemeral', 'groups', 'Set group disappearing message duration.', { jid: 'group jid', duration: 'number' }, BAILEYS_DOCS.groups),
  action('group.settingUpdate', 'groups', 'Update group announcement or lock setting.', { jid: 'group jid', setting: 'announcement|not_announcement|locked|unlocked' }, BAILEYS_DOCS.groups),
  action('group.memberAddMode', 'groups', 'Update group member add mode.', { jid: 'group jid', mode: 'admin_add|all_member_add' }, BAILEYS_DOCS.groups),
  action('group.joinApprovalMode', 'groups', 'Turn group join approval on or off.', { jid: 'group jid', mode: 'on|off' }, BAILEYS_DOCS.groups),

  action('business.profile', 'business', 'Fetch WhatsApp Business profile.', { jid: 'phone or jid' }, BAILEYS_DOCS.business),
  action('business.catalog', 'business', 'Fetch business product catalog.', { jid: 'phone or jid', limit: 'number optional', cursor: 'string optional' }, BAILEYS_DOCS.business),
  action('business.collections', 'business', 'Fetch business product collections.', { jid: 'phone or jid optional', limit: 'number optional' }, BAILEYS_DOCS.business),
  action('business.orderDetails', 'business', 'Fetch order details with order id and token.', { orderId: 'string', tokenBase64: 'string' }, BAILEYS_DOCS.business),

  action('newsletter.create', 'newsletter', 'Create newsletter/channel.', { name: 'string', description: 'string optional' }, BAILEYS_DOCS.business),
  action('newsletter.metadata', 'newsletter', 'Fetch newsletter metadata by invite or jid.', { type: 'invite|jid', key: 'string' }, BAILEYS_DOCS.business),
  action('newsletter.subscribers', 'newsletter', 'Fetch newsletter subscriber count.', { jid: 'newsletter jid' }, BAILEYS_DOCS.business),
  action('newsletter.follow', 'newsletter', 'Follow newsletter.', { jid: 'newsletter jid' }, BAILEYS_DOCS.business),
  action('newsletter.unfollow', 'newsletter', 'Unfollow newsletter.', { jid: 'newsletter jid' }, BAILEYS_DOCS.business),
  action('newsletter.mute', 'newsletter', 'Mute newsletter.', { jid: 'newsletter jid' }, BAILEYS_DOCS.business),
  action('newsletter.unmute', 'newsletter', 'Unmute newsletter.', { jid: 'newsletter jid' }, BAILEYS_DOCS.business),
  action('newsletter.updateName', 'newsletter', 'Update newsletter name.', { jid: 'newsletter jid', name: 'string' }, BAILEYS_DOCS.business),
  action('newsletter.updateDescription', 'newsletter', 'Update newsletter description.', { jid: 'newsletter jid', description: 'string' }, BAILEYS_DOCS.business),
  action('newsletter.reactMessage', 'newsletter', 'React to newsletter message.', { jid: 'newsletter jid', serverId: 'string', reaction: 'string optional' }, BAILEYS_DOCS.business),
  action('newsletter.fetchMessages', 'newsletter', 'Fetch newsletter messages.', { jid: 'newsletter jid', count: 'number', since: 'number', after: 'number' }, BAILEYS_DOCS.business),
  action('newsletter.subscribeUpdates', 'newsletter', 'Subscribe to newsletter updates.', { jid: 'newsletter jid' }, BAILEYS_DOCS.business),
  action('newsletter.adminCount', 'newsletter', 'Fetch newsletter admin count.', { jid: 'newsletter jid' }, BAILEYS_DOCS.business),
  action('newsletter.delete', 'newsletter', 'Delete newsletter owned by the account.', { jid: 'newsletter jid' }, BAILEYS_DOCS.business),

  action('chat.modify', 'chat', 'Run Baileys chatModify for archive, pin, mute, clear, mark read, delete, labels, quick replies.', { jid: 'phone or jid', modification: 'object' }, BAILEYS_DOCS.appState),
  action('contact.addOrEdit', 'contacts', 'Add or edit a contact.', { jid: 'phone or jid', contact: 'ContactAction object' }, BAILEYS_DOCS.appState),
  action('contact.remove', 'contacts', 'Remove contact.', { jid: 'phone or jid' }, BAILEYS_DOCS.appState),

  action('call.createLink', 'calls', 'Create WhatsApp audio or video call link.', { type: 'audio|video', startTime: 'number optional' }, BAILEYS_DOCS.socket)
];

module.exports = {
  BAILEYS_DOCS,
  BAILEYS_CAPABILITIES
};
