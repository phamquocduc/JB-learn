from __future__ import annotations

from abc import ABC, abstractmethod
import logging
from typing import Any, Optional

from shadowing.services.cloudinary import (
    delete_media,
    is_cloudinary_configured,
    upload_media,
)

logger = logging.getLogger(__name__)


class MediaStorageAdapter(ABC):
    """Adapter interface abstracting media persistence (Cloudinary vs local FileField)."""

    @abstractmethod
    def store_uploaded_media(
        self,
        media_file: Any,
        *,
        has_thumbnail: bool = False,
        has_duration: bool = False,
    ) -> dict[str, Any]:
        """Store uploaded media and return extra fields for ShadowingVideo creation."""
        ...

    @abstractmethod
    def delete_stored_media(self, instance: Any) -> None:
        """Clean up remote media asset when a ShadowingVideo is deleted."""
        ...


class CloudinaryStorageAdapter(MediaStorageAdapter):
    """Stores uploaded audio/video directly in Cloudinary."""

    def store_uploaded_media(
        self,
        media_file: Any,
        *,
        has_thumbnail: bool = False,
        has_duration: bool = False,
    ) -> dict[str, Any]:
        if not media_file:
            return {}
        try:
            c_res = upload_media(
                media_file, folder="shadowing_media", resource_type="auto"
            )
            extra: dict[str, Any] = {
                "media_url": c_res.get("secure_url", ""),
                "cloudinary_public_id": c_res.get("public_id", ""),
                "media_file": None,
            }
            if not has_thumbnail and c_res.get("thumbnail_url"):
                extra["thumbnail_url"] = c_res["thumbnail_url"]
            if not has_duration and c_res.get("duration_seconds"):
                extra["duration_seconds"] = c_res["duration_seconds"]
            return extra
        except Exception as exc:
            logger.warning(
                "Cloudinary upload failed, falling back to local file storage: %s",
                exc,
            )
            return {}

    def delete_stored_media(self, instance: Any) -> None:
        public_id = getattr(instance, "cloudinary_public_id", "")
        if public_id:
            delete_media(public_id)


class LocalMediaStorageAdapter(MediaStorageAdapter):
    """Fallback adapter relying on Django's local FileField storage."""

    def store_uploaded_media(
        self,
        media_file: Any,
        *,
        has_thumbnail: bool = False,
        has_duration: bool = False,
    ) -> dict[str, Any]:
        return {}

    def delete_stored_media(self, instance: Any) -> None:
        return None


def get_media_storage_adapter() -> MediaStorageAdapter:
    """Factory returning the active MediaStorageAdapter based on configuration."""
    if is_cloudinary_configured():
        return CloudinaryStorageAdapter()
    return LocalMediaStorageAdapter()
