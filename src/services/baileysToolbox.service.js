const { BAILEYS_CAPABILITIES, BAILEYS_DOCS } = require('../config/baileysCapabilities');
const env = require('../config/env');
const whatsappService = require('./whatsapp.service');
const { AppError } = require('../utils/errors');
const { normalizeIndonesianPhone } = require('../utils/phone');

const jidSuffixes = [
  '@s.whatsapp.net',
  '@g.us',
  '@broadcast',
  '@newsletter',
  '@lid'
];

const privacyValues = ['all', 'contacts', 'contact_blacklist', 'none'];
const groupAddPrivacyValues = ['all', 'contacts', 'contact_blacklist'];
const onlinePrivacyValues = ['all', 'match_last_seen'];
const readReceiptValues = ['all', 'none'];
const callPrivacyValues = ['all', 'known'];
const messagesPrivacyValues = ['all', 'contacts'];
const presenceValues = ['unavailable', 'available', 'composing', 'recording', 'paused'];
const groupParticipantActions = ['add', 'remove', 'promote', 'demote', 'modify'];
const groupRequestActions = ['approve', 'reject'];
const groupSettings = ['announcement', 'not_announcement', 'locked', 'unlocked'];
const groupAddModes = ['admin_add', 'all_member_add'];
const onOff = ['on', 'off'];
const callTypes = ['audio', 'video'];
const newsletterLookupTypes = ['invite', 'jid'];

const hasJidSuffix = (value) => {
  return jidSuffixes.some((suffix) => value.endsWith(suffix));
};

const required = (params, key) => {
  const value = params?.[key];

  if (value === undefined || value === null || value === '') {
    throw new AppError(`${key} is required`, 400);
  }

  return value;
};

const asArray = (value, key) => {
  if (!Array.isArray(value) || value.length === 0) {
    throw new AppError(`${key} must be a non-empty array`, 400);
  }

  return value;
};

const optionalNumber = (value, fallback = undefined) => {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    throw new AppError('number value is invalid', 400);
  }

  return parsed;
};

const enumValue = (value, allowed, key = 'value') => {
  if (!allowed.includes(value)) {
    throw new AppError(`${key} must be one of: ${allowed.join(', ')}`, 400);
  }

  return value;
};

const mediaFromParams = (params, key) => {
  const url = required(params, key);

  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
    throw new AppError(`${key} must be an http or https URL`, 400);
  }

  return { url };
};

const normalizeJid = async (value, { verifyUser = false, allowSelf = false } = {}) => {
  if (allowSelf && (!value || value === 'me')) {
    const sock = whatsappService.getSocket();
    return sock.user?.id;
  }

  const raw = String(required({ value }, 'value')).trim();

  if (hasJidSuffix(raw)) {
    return raw;
  }

  const phone = normalizeIndonesianPhone(raw);

  if (!verifyUser) {
    return `${phone}@s.whatsapp.net`;
  }

  const sock = whatsappService.getSocket();
  const [waUser] = await sock.onWhatsApp(phone);

  if (!waUser || !waUser.exists) {
    throw new AppError('Phone number is not registered on WhatsApp', 404);
  }

  return waUser.jid;
};

const normalizeJids = async (values, options = {}) => {
  const entries = asArray(values, 'jids');
  return Promise.all(entries.map((entry) => normalizeJid(entry, options)));
};

const normalizeParticipants = async (values) => {
  const entries = asArray(values, 'participants');
  return Promise.all(entries.map((entry) => normalizeJid(entry)));
};

const buildMessageContent = (params) => {
  if (params.content && typeof params.content === 'object' && !Array.isArray(params.content)) {
    return params.content;
  }

  const type = required(params, 'type');

  switch (type) {
    case 'text':
      return {
        text: required(params, 'text'),
        ...(params.edit ? { edit: params.edit } : {}),
        ...(params.linkPreview !== undefined ? { linkPreview: params.linkPreview } : {})
      };

    case 'image':
      return {
        image: mediaFromParams(params, 'url'),
        ...(params.caption ? { caption: params.caption } : {}),
        ...(params.mimetype ? { mimetype: params.mimetype } : {})
      };

    case 'video':
      return {
        video: mediaFromParams(params, 'url'),
        ...(params.caption ? { caption: params.caption } : {}),
        ...(params.mimetype ? { mimetype: params.mimetype } : {}),
        ...(params.gifPlayback !== undefined ? { gifPlayback: Boolean(params.gifPlayback) } : {}),
        ...(params.ptv !== undefined ? { ptv: Boolean(params.ptv) } : {})
      };

    case 'audio':
      return {
        audio: mediaFromParams(params, 'url'),
        ...(params.mimetype ? { mimetype: params.mimetype } : {}),
        ...(params.ptt !== undefined ? { ptt: Boolean(params.ptt) } : {}),
        ...(params.seconds !== undefined ? { seconds: optionalNumber(params.seconds) } : {})
      };

    case 'document':
      return {
        document: mediaFromParams(params, 'url'),
        mimetype: required(params, 'mimetype'),
        ...(params.fileName ? { fileName: params.fileName } : {}),
        ...(params.caption ? { caption: params.caption } : {})
      };

    case 'sticker':
      return {
        sticker: mediaFromParams(params, 'url'),
        ...(params.isAnimated !== undefined ? { isAnimated: Boolean(params.isAnimated) } : {})
      };

    case 'location':
      return {
        location: {
          degreesLatitude: optionalNumber(required(params, 'latitude')),
          degreesLongitude: optionalNumber(required(params, 'longitude')),
          ...(params.name ? { name: params.name } : {}),
          ...(params.address ? { address: params.address } : {})
        }
      };

    case 'contact':
      return {
        contacts: {
          displayName: params.displayName,
          contacts: asArray(params.contacts, 'contacts')
        }
      };

    case 'poll':
      return {
        poll: {
          name: required(params, 'name'),
          values: asArray(params.values, 'values'),
          selectableCount: optionalNumber(params.selectableCount, 1)
        }
      };

    case 'reaction':
      return {
        react: {
          text: params.text || '',
          key: required(params, 'key')
        }
      };

    case 'delete':
      return {
        delete: required(params, 'key')
      };

    case 'disappearing':
      return {
        disappearingMessagesInChat: params.duration === undefined ? true : optionalNumber(params.duration)
      };

    default:
      throw new AppError(`Unsupported message type: ${type}`, 400);
  }
};

const messageOptions = (params) => {
  const options = params.options && typeof params.options === 'object' ? { ...params.options } : {};

  for (const key of ['ephemeralExpiration', 'mediaUploadTimeoutMs', 'backgroundColor', 'font', 'broadcast', 'statusJidList', 'messageId']) {
    if (params[key] !== undefined) {
      options[key] = params[key];
    }
  }

  return options;
};

class BaileysToolboxService {
  getCapabilities() {
    const categories = BAILEYS_CAPABILITIES.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + 1;
      return acc;
    }, {});

    return {
      docs: BAILEYS_DOCS,
      count: BAILEYS_CAPABILITIES.length,
      categories,
      capabilities: BAILEYS_CAPABILITIES
    };
  }

  async execute(action, params = {}) {
    if (!BAILEYS_CAPABILITIES.some((capability) => capability.name === action)) {
      throw new AppError(`Unsupported Baileys action: ${action}`, 400);
    }

    switch (action) {
      case 'account.status':
        return whatsappService.getStatus();

      case 'account.onWhatsApp': {
        const sock = whatsappService.getSocket();
        const phones = asArray(params.phones, 'phones').map(normalizeIndonesianPhone);
        return sock.onWhatsApp(...phones);
      }

      case 'account.requestPairingCode': {
        const sock = whatsappService.getSocket({ requireConnected: false });
        return {
          code: await sock.requestPairingCode(normalizeIndonesianPhone(required(params, 'phone')), params.customCode)
        };
      }

      case 'account.logout': {
        const sock = whatsappService.getSocket({ requireConnected: false });
        await sock.logout(params.message);
        return { loggedOut: true };
      }

      case 'message.send': {
        const jid = await normalizeJid(required(params, 'to'), { verifyUser: params.verifyUser !== false });
        return whatsappService.sendAnyMessage(jid, buildMessageContent(params), messageOptions(params));
      }

      case 'message.read': {
        const sock = whatsappService.getSocket();
        await sock.readMessages(asArray(params.keys, 'keys'));
        return { read: true };
      }

      case 'message.receipt': {
        const sock = whatsappService.getSocket();
        await sock.sendReceipt(required(params, 'jid'), params.participant, asArray(params.messageIds, 'messageIds'), params.type);
        return { sent: true };
      }

      case 'presence.update': {
        const sock = whatsappService.getSocket();
        const toJid = params.to ? await normalizeJid(params.to) : undefined;
        await sock.sendPresenceUpdate(enumValue(required(params, 'type'), presenceValues, 'type'), toJid);
        return { sent: true };
      }

      case 'presence.subscribe': {
        const sock = whatsappService.getSocket();
        await sock.presenceSubscribe(await normalizeJid(required(params, 'jid')));
        return { subscribed: true };
      }

      case 'profile.pictureUrl': {
        const sock = whatsappService.getSocket();
        return {
          url: await sock.profilePictureUrl(await normalizeJid(required(params, 'jid')), params.type || 'preview', params.timeoutMs)
        };
      }

      case 'profile.fetchStatus': {
        const sock = whatsappService.getSocket();
        return sock.fetchStatus(...await normalizeJids(params.jids));
      }

      case 'profile.fetchDisappearingDuration': {
        const sock = whatsappService.getSocket();
        return sock.fetchDisappearingDuration(...await normalizeJids(params.jids));
      }

      case 'profile.updateName': {
        const sock = whatsappService.getSocket();
        await sock.updateProfileName(required(params, 'name'));
        return { updated: true };
      }

      case 'profile.updateStatus': {
        const sock = whatsappService.getSocket();
        await sock.updateProfileStatus(required(params, 'status'));
        return { updated: true };
      }

      case 'profile.updatePicture': {
        const sock = whatsappService.getSocket();
        const jid = await normalizeJid(params.jid || 'me', { allowSelf: true });
        const dimensions = params.width && params.height ? { width: optionalNumber(params.width), height: optionalNumber(params.height) } : undefined;
        await sock.updateProfilePicture(jid, mediaFromParams(params, 'url'), dimensions);
        return { updated: true };
      }

      case 'profile.removePicture': {
        const sock = whatsappService.getSocket();
        await sock.removeProfilePicture(await normalizeJid(params.jid || 'me', { allowSelf: true }));
        return { removed: true };
      }

      case 'privacy.fetchSettings':
        return whatsappService.getSocket().fetchPrivacySettings(Boolean(params.force));

      case 'privacy.fetchBlocklist':
        return whatsappService.getSocket().fetchBlocklist();

      case 'privacy.updateBlockStatus': {
        const sock = whatsappService.getSocket();
        await sock.updateBlockStatus(await normalizeJid(required(params, 'jid')), enumValue(required(params, 'action'), ['block', 'unblock'], 'action'));
        return { updated: true };
      }

      case 'privacy.updateLastSeen':
        await whatsappService.getSocket().updateLastSeenPrivacy(enumValue(required(params, 'value'), privacyValues));
        return { updated: true };

      case 'privacy.updateOnline':
        await whatsappService.getSocket().updateOnlinePrivacy(enumValue(required(params, 'value'), onlinePrivacyValues));
        return { updated: true };

      case 'privacy.updateProfilePicture':
        await whatsappService.getSocket().updateProfilePicturePrivacy(enumValue(required(params, 'value'), privacyValues));
        return { updated: true };

      case 'privacy.updateStatus':
        await whatsappService.getSocket().updateStatusPrivacy(enumValue(required(params, 'value'), privacyValues));
        return { updated: true };

      case 'privacy.updateReadReceipts':
        await whatsappService.getSocket().updateReadReceiptsPrivacy(enumValue(required(params, 'value'), readReceiptValues));
        return { updated: true };

      case 'privacy.updateGroupsAdd':
        await whatsappService.getSocket().updateGroupsAddPrivacy(enumValue(required(params, 'value'), groupAddPrivacyValues));
        return { updated: true };

      case 'privacy.updateCalls':
        await whatsappService.getSocket().updateCallPrivacy(enumValue(required(params, 'value'), callPrivacyValues));
        return { updated: true };

      case 'privacy.updateMessages':
        await whatsappService.getSocket().updateMessagesPrivacy(enumValue(required(params, 'value'), messagesPrivacyValues));
        return { updated: true };

      case 'privacy.updateLinkPreviews':
        await whatsappService.getSocket().updateDisableLinkPreviewsPrivacy(Boolean(params.disabled));
        return { updated: true };

      case 'privacy.updateDefaultDisappearingMode':
        await whatsappService.getSocket().updateDefaultDisappearingMode(optionalNumber(required(params, 'duration')));
        return { updated: true };

      case 'group.list':
        return whatsappService.getSocket().groupFetchAllParticipating();

      case 'group.metadata':
        return whatsappService.getSocket().groupMetadata(required(params, 'jid'));

      case 'group.create':
        return whatsappService.getSocket().groupCreate(required(params, 'subject'), await normalizeParticipants(params.participants));

      case 'group.leave':
        await whatsappService.getSocket().groupLeave(required(params, 'jid'));
        return { left: true };

      case 'group.updateSubject':
        await whatsappService.getSocket().groupUpdateSubject(required(params, 'jid'), required(params, 'subject'));
        return { updated: true };

      case 'group.updateDescription':
        await whatsappService.getSocket().groupUpdateDescription(required(params, 'jid'), params.description);
        return { updated: true };

      case 'group.participantsUpdate':
        return whatsappService.getSocket().groupParticipantsUpdate(required(params, 'jid'), await normalizeParticipants(params.participants), enumValue(required(params, 'action'), groupParticipantActions, 'action'));

      case 'group.requestParticipantsList':
        return whatsappService.getSocket().groupRequestParticipantsList(required(params, 'jid'));

      case 'group.requestParticipantsUpdate':
        return whatsappService.getSocket().groupRequestParticipantsUpdate(required(params, 'jid'), await normalizeParticipants(params.participants), enumValue(required(params, 'action'), groupRequestActions, 'action'));

      case 'group.inviteCode':
        return { code: await whatsappService.getSocket().groupInviteCode(required(params, 'jid')) };

      case 'group.revokeInvite':
        return { code: await whatsappService.getSocket().groupRevokeInvite(required(params, 'jid')) };

      case 'group.acceptInvite':
        return { jid: await whatsappService.getSocket().groupAcceptInvite(required(params, 'code')) };

      case 'group.getInviteInfo':
        return whatsappService.getSocket().groupGetInviteInfo(required(params, 'code'));

      case 'group.toggleEphemeral':
        await whatsappService.getSocket().groupToggleEphemeral(required(params, 'jid'), optionalNumber(required(params, 'duration')));
        return { updated: true };

      case 'group.settingUpdate':
        await whatsappService.getSocket().groupSettingUpdate(required(params, 'jid'), enumValue(required(params, 'setting'), groupSettings, 'setting'));
        return { updated: true };

      case 'group.memberAddMode':
        await whatsappService.getSocket().groupMemberAddMode(required(params, 'jid'), enumValue(required(params, 'mode'), groupAddModes, 'mode'));
        return { updated: true };

      case 'group.joinApprovalMode':
        await whatsappService.getSocket().groupJoinApprovalMode(required(params, 'jid'), enumValue(required(params, 'mode'), onOff, 'mode'));
        return { updated: true };

      case 'business.profile':
        return whatsappService.getSocket().getBusinessProfile(await normalizeJid(required(params, 'jid')));

      case 'business.catalog':
        return whatsappService.getSocket().getCatalog({
          jid: params.jid ? await normalizeJid(params.jid) : undefined,
          limit: optionalNumber(params.limit, 10),
          cursor: params.cursor
        });

      case 'business.collections':
        return whatsappService.getSocket().getCollections(params.jid ? await normalizeJid(params.jid) : undefined, optionalNumber(params.limit, 10));

      case 'business.orderDetails':
        return whatsappService.getSocket().getOrderDetails(required(params, 'orderId'), required(params, 'tokenBase64'));

      case 'newsletter.create':
        return whatsappService.getSocket().newsletterCreate(required(params, 'name'), params.description);

      case 'newsletter.metadata':
        return whatsappService.getSocket().newsletterMetadata(enumValue(required(params, 'type'), newsletterLookupTypes, 'type'), required(params, 'key'));

      case 'newsletter.subscribers':
        return whatsappService.getSocket().newsletterSubscribers(required(params, 'jid'));

      case 'newsletter.follow':
        return whatsappService.getSocket().newsletterFollow(required(params, 'jid'));

      case 'newsletter.unfollow':
        return whatsappService.getSocket().newsletterUnfollow(required(params, 'jid'));

      case 'newsletter.mute':
        return whatsappService.getSocket().newsletterMute(required(params, 'jid'));

      case 'newsletter.unmute':
        return whatsappService.getSocket().newsletterUnmute(required(params, 'jid'));

      case 'newsletter.updateName':
        return whatsappService.getSocket().newsletterUpdateName(required(params, 'jid'), required(params, 'name'));

      case 'newsletter.updateDescription':
        return whatsappService.getSocket().newsletterUpdateDescription(required(params, 'jid'), required(params, 'description'));

      case 'newsletter.reactMessage':
        await whatsappService.getSocket().newsletterReactMessage(required(params, 'jid'), required(params, 'serverId'), params.reaction);
        return { reacted: true };

      case 'newsletter.fetchMessages':
        return whatsappService.getSocket().newsletterFetchMessages(required(params, 'jid'), optionalNumber(required(params, 'count')), optionalNumber(params.since, 0), optionalNumber(params.after, 0));

      case 'newsletter.subscribeUpdates':
        return whatsappService.getSocket().subscribeNewsletterUpdates(required(params, 'jid'));

      case 'newsletter.adminCount':
        return { count: await whatsappService.getSocket().newsletterAdminCount(required(params, 'jid')) };

      case 'newsletter.delete':
        await whatsappService.getSocket().newsletterDelete(required(params, 'jid'));
        return { deleted: true };

      case 'chat.modify':
        await whatsappService.getSocket().chatModify(required(params, 'modification'), await normalizeJid(required(params, 'jid')));
        return { modified: true };

      case 'contact.addOrEdit':
        await whatsappService.getSocket().addOrEditContact(await normalizeJid(required(params, 'jid')), required(params, 'contact'));
        return { saved: true };

      case 'contact.remove':
        await whatsappService.getSocket().removeContact(await normalizeJid(required(params, 'jid')));
        return { removed: true };

      case 'call.createLink':
        return {
          link: await whatsappService.getSocket().createCallLink(enumValue(required(params, 'type'), callTypes, 'type'), params.startTime ? { startTime: optionalNumber(params.startTime) } : undefined)
        };

      default:
        throw new AppError(`Unhandled Baileys action: ${action}`, 500);
    }
  }
}

module.exports = new BaileysToolboxService();
