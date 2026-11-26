#!/bin/bash
# Cleaning podman : list, check, delete (after confirmation) images and volumes dangling
# Usage:
# 	./clean_podman.sh				read only: list without deleting
# 	./clean_podman.sh --delete		ask to delete, confirmation necessary
#

set -euo pipefail

OPTION="list"

C_NONE=0		#images without tag <none>
C_FREE=0		#images used by no container
C_VOLUMES=0		#volumes used by no contaienr
C_VOL_PROJECT=0 #volumes who belongs to a compose project
OLD_VOL=()		#names of unused volumes with no compose project

title() { echo "=== $1 ==="; }
confirm() { # return "true" only if we type 'o'
	local rep
	read -r -p "$1 [o/N] " rep || return 1
	[[ $rep =~ ^[oO]$ ]]
}
list_options(){
		case "${1:-}" in
			"") ;;
			--delete) OPTION="delete" ;;
			--delete-old) OPTION="delete-old" ;;
			*) echo "Option not known: $1" >&2 ; exit 1 ;;
		esac
}

list_space(){
		title "Used Space Disk"
		podman system df
}
clean_images_none(){
		title "Images without tag <none> : No risk"
		local ids
		mapfile -t ids < <(podman images --filter dangling=true --quiet | sort -u)
		C_NONE=${#ids[@]}
		if (( C_NONE == 0 )); then
			echo "None found"; return
		fi

		podman images --filter dangling=true
		if [[ $OPTION == delete ]] && confirm "Delete them ?"; then
			podman image prune --force
		fi
}
clean_images_free() {
		title "Images used by no container: without any risk. Re-download after"
		local ids
		mapfile -t ids < <(podman images --filter containers=false --quiet | sort -u)
		C_FREE=${#ids[@]}
		if (( C_FREE == 0 )); then
				echo "None found"; return
		fi
		podman images --filter containers=false
		if [[ $OPTION == delete ]] && confirm "Delete them ?"; then
			podman image prune --all --force
		fi
}
project_volume(){	#list the name of project compose, or none
	podman volume inspect "$1" \
			--format '{{index .Labels "com.docker.compose.project"}}{{index .Labels "io.podman.compose.project"}}'
}
handle_volumes(){
		local v=$1 project
		project=$(project_volume "$v")
		echo
		echo "Volume: $v (created at $(podman volume inspect "$v" --format '{{.CreatedAt}}'))"
		if [[ -n $project ]]; then
				echo "/!\ Project compose << $project>>: could contains your data base"
				C_VOL_PROJECT=$((C_VOL_PROJECT + 1))
		else
				OLD_VOL+=("$v") #remembered for --delete-old
		fi
		[[ $OPTION == delete ]] || return 0
		if confirm " Delete $v ?"; then
			podman volume rm "$v"
			echo " --> deleted"
		else
			echo " --> kept"
		fi
}

clean_volumes(){
	title "Volumes used by no container: NEED CHECK"
	local volumes v
	mapfile -t volumes < <(podman volume ls --filter dangling=true --format '{{.Name}}')
	C_VOLUMES=${#volumes[@]}
	if (( C_VOLUMES == 0)); then echo "None"; return; fi
	for v in "${volumes[@]}"; do
			handle_volumes "$v"
	done
}

summary(){
		echo
		title "Summary: What can be deleted"
		printf '	%-44s %3d\n' "Images without tag <none> (no risk):" "$C_NONE"
		printf '	%-44s %3d\n' "Images used by no container (no risk):" "$C_FREE"
		echo " (this number already includes the <none> images)"
		printf '	%-44s %3d\n' "Volumes used by no container:" "$C_VOLUMES"
		printf '	%-44s %3d\n' "  of which belong to a compose project /!\\" "$C_VOL_PROJECT"
		printf '	%-44s %3d\n' " of which have no project (often old ones)" "$((C_VOLUMES - C_VOL_PROJECT))"
		echo "	DIsk space you can get back: see the Reclaimable column at the top"
}

delete_old_volumes(){ #only with --delete-old
	[[ $OPTION == delete-old ]] || return 0
	echo
	title "Delete every volume with no compose project"
	if (( ${#OLD_VOL[@]} == 0 )); then
			echo "None to delete"; return
	fi
	printf '	%s\n' "${OLD_VOL[@]}"
	echo "Compose project volumes (your data base) are NOT in this list and will be kept"
	confirm "Delete these ${#OLD_VOL[@]} volume(s) ?" || { echo " --nothing deleted"; return 0; }
	local v ok=0 failed=0
	for v in "${OLD_VOL[@]}"; do
		#if one fails, keep going with the others
		if podman volume rm "$v" >/dev/null; then
			ok=$((ok + 1 ))
		else
			failed=$((failed + 1))
		fi
	done
	echo " --> $ok deleted, $failed failed"
}

main(){
	list_options "$@"
	[[ $OPTION == list ]] && echo "Read only (add --delete to delete them)"
	list_space
	clean_images_none
	clean_images_free
	clean_volumes
	summary
	delete_old_volumes
}

main "$@"
