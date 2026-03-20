import NextAuth from 'next-auth';
import DiscordProvider from 'next-auth/providers/discord';

/**
 * NextAuth Configuration with Discord OAuth2
 * Allows all users to login, but marks new users as pending activation
 */
export const authOptions = {
  providers: [
    DiscordProvider({
      clientId: process.env.DISCORD_CLIENT_ID,
      clientSecret: process.env.DISCORD_CLIENT_SECRET,
      authorization: {
        params: {
          scope: 'identify guilds guilds.members.read',
        },
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      try {
        // Check if user exists in database
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/check/${profile.id}`
        );

        if (!response.ok) {
          // User not in database - allow login but mark as pending activation
          console.log(`User ${profile.id} not found - allowing login for activation`);
          user.discordId = profile.id;
          user.discriminator = profile.discriminator;
          user.avatar = profile.avatar;
          user.role = null;
          user.isAdmin = false;
          user.globalRole = null;
          user.workspaceId = null;
          user.needsActivation = true; // Mark as needing activation
          return true;
        }

        const userData = await response.json();

        // Check if user is active
        if (!userData.isActive) {
          console.log(`User ${profile.id} is inactive - access denied`);
          return false; // User is deactivated
        }

        // Store user data from database
        user.discordId = profile.id;
        user.discriminator = profile.discriminator;
        user.avatar = profile.avatar;
        user.role = userData.role;
        user.isAdmin = userData.role === 'admin';
        user.globalRole = userData.globalRole;
        user.workspaceId = userData.workspaceId;
        user.needsActivation = false;

        return true;
      } catch (error) {
        console.error('Error in signIn callback:', error);
        // On error, allow login for activation
        user.discordId = profile.id;
        user.discriminator = profile.discriminator;
        user.avatar = profile.avatar;
        user.needsActivation = true;
        return true;
      }
    },
    async jwt({ token, user, account }) {
      if (user) {
        token.discordId = user.discordId;
        token.discriminator = user.discriminator;
        token.avatar = user.avatar;
        token.role = user.role;
        token.isAdmin = user.isAdmin;
        token.globalRole = user.globalRole;
        token.workspaceId = user.workspaceId;
        token.needsActivation = user.needsActivation;
      }
      if (account) {
        token.accessToken = account.access_token;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.discordId = token.discordId;
      session.user.discriminator = token.discriminator;
      session.user.avatar = token.avatar;
      session.user.role = token.role;
      session.user.isAdmin = token.isAdmin;
      session.user.globalRole = token.globalRole;
      session.user.workspaceId = token.workspaceId;
      session.user.needsActivation = token.needsActivation;
      session.accessToken = token.accessToken;

      // Only update lastLogin for existing users
      if (!token.needsActivation && token.discordId) {
        try {
          await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              discordId: session.user.discordId,
              username: session.user.name,
              discriminator: session.user.discriminator,
              avatar: session.user.avatar,
            }),
          });
        } catch (error) {
          console.error('Error updating user login:', error);
        }
      }

      return session;
    },
  },
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },
  secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
