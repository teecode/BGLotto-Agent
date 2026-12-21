<template>
    <div class="min-h-screen bg-navy-50 dark:bg-navy-900">
        <a href="#main" class="sr-only z-50 rounded-xl bg-brand-500 px-4 py-2 font-bold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>

        <SideNavigation v-model:open="menuOpen" />

        <div class="lg:pl-64">
            <TopBar @menu="menuOpen = true" />
            <!-- min-w-0 keeps a wide table scrolling inside its own card instead of stretching the page -->
            <main id="main" class="mx-auto w-full min-w-0 max-w-[1500px] px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-10">
                <RouterView></RouterView>
            </main>
        </div>

        <BottomTabs @menu="menuOpen = true" />
    </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { useNotificationStore } from '@/stores/notifications';
import { agencyApiAccess } from '@/services/apiAccess';
import SideNavigation from '../components/SideNavigation.vue';
import TopBar from '../components/TopBar.vue';
import BottomTabs from '../components/BottomTabs.vue';

const menuOpen = ref(false);

const authStore = useAuthStore();
const notificationStore = useNotificationStore();

/**
 * Whether the API Integrations entry shows. The sign-in answer carries hasApiAccess, but MaxiLotto can switch
 * API access on or off at any time, so it is asked again here. An agency that was switched off keeps the entry,
 * to read its history. A failed check leaves the menu as it was.
 */
const refreshApiAccess = async () => {
    try {
        const res = await agencyApiAccess.status();
        if (authStore.user?.hasApiAccess !== res.showMenu || authStore.user?.apiAccessStatus !== res.status) {
            authStore.user = { ...authStore.user, hasApiAccess: res.showMenu, apiAccessStatus: res.status };
        }
    } catch {
        // Older API without the status call, or offline: keep what sign-in said
    }
};

const refreshUnread = () => {
    if (document.visibilityState === 'visible') {
        notificationStore.fetchUnreadCount(Number(authStore.user?.shopId ?? 0));
        refreshApiAccess();
    }
};

// The unread badge and the API menu entry are checked on arrival and again whenever the agent comes back to this tab
onMounted(() => {
    refreshUnread();
    document.addEventListener('visibilitychange', refreshUnread);
});
onBeforeUnmount(() => document.removeEventListener('visibilitychange', refreshUnread));
</script>
